// Shadow mode (docs/INTERFACES.md §10): reads the product on a real store's page after the user
// clicks "Aldım, kaydet" in the popup. Pure: it gets the page's URL and its JSON-LD script texts
// (collected by chrome.scripting on the click) and returns what to record, or an error code.
// Same JSON-LD rules as agent/src/jsonld.ts: skip variants and recommendations, accept
// ProductGroup (MediaMarkt), find a Product nested inside other nodes (MediaMarkt's BuyAction).

/** Stores where a purchase can be recorded. Trendyol isn't one (§10). */
export const SHADOW_STORES = [
  [/(^|\.)vatanbilgisayar\.com$/, 'vatan'],
  [/(^|\.)mediamarkt\.com\.tr$/, 'mediamarkt'],
  [/(^|\.)hepsiburada\.com$/, 'hepsiburada'],
];

export function shadowStoreFor(url) {
  let host;
  try {
    host = new URL(url).hostname;
  } catch {
    return null;
  }
  return SHADOW_STORES.find(([re]) => re.test(host))?.[1] ?? null;
}

// Keys that point at *other* products: variants, recommendations, and the product a review is
// about (Hepsiburada's Review blocks name other colour variants under itemReviewed).
const OTHER_PRODUCT_KEYS = new Set(['hasVariant', 'isVariantOf', 'isRelatedTo', 'isSimilarTo', 'isAccessoryOrSparePartFor', 'isConsumableFor', 'model', 'itemReviewed', 'review']);

function parse(text) {
  try {
    return JSON.parse(text);
  } catch {
    // Vatan puts raw control characters inside strings; outside strings they're just whitespace.
    try {
      return JSON.parse(String(text).replace(/[\u0000-\u001F]/g, ' '));
    } catch {
      return null;
    }
  }
}

function flatten(value, depth = 0) {
  if (depth > 8) return [];
  if (Array.isArray(value)) return value.flatMap((v) => flatten(v, depth + 1));
  if (value && typeof value === 'object') {
    const children = Object.entries(value).filter(([k]) => !OTHER_PRODUCT_KEYS.has(k)).map(([, v]) => v);
    return [value, ...children.flatMap((v) => flatten(v, depth + 1))];
  }
  return [];
}

const isType = (node, t) => [].concat(node?.['@type'] ?? []).some((x) => x === t || x === `https://schema.org/${t}` || x === `http://schema.org/${t}`);

/** "1189.00", "1.189,00", 1189 → 118900 kuruş (integer math); NaN if unreadable. */
export function toKurus(price) {
  if (typeof price === 'number') return Number.isFinite(price) && price > 0 ? Math.round(price * 100) : NaN;
  const s = String(price ?? '').trim();
  let m = s.match(/^(\d+)(?:\.(\d{1,2}))?$/); // 1189.00
  if (m) return Number(m[1]) * 100 + Number((m[2] || '0').padEnd(2, '0'));
  m = s.match(/^(\d{1,3}(?:\.\d{3})+|\d+),(\d{1,2})$/); // 1.189,00
  if (m) return Number(m[1].replace(/\./g, '')) * 100 + Number(m[2].padEnd(2, '0'));
  return NaN;
}

const text = (v, max) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : null);

function categoryOf(node) {
  const c = node.category;
  if (typeof c === 'string') return text(c, 300);
  if (c && typeof c === 'object' && typeof c.name === 'string') return text(c.name, 300);
  return null;
}

/**
 * Do these two URLs show the same product? Hepsiburada's canonical slug can differ from the
 * address bar (/airpods-5-pm-X vs /apple-airpods-5-pm-X), so it compares the product ID there;
 * elsewhere the path.
 */
export function sameProduct(a, b) {
  const hb = (u) => u.pathname.match(/-(?:p|pm)-([A-Za-z0-9]+)$/)?.[1] ?? null;
  return (hb(a) && hb(a) === hb(b)) || a.pathname === b.pathname;
}

/**
 * page = { url, ld: [jsonld script texts], title }.
 * Returns { ok: true, purchase } or { ok: false, error }:
 * - not_supported: not one of the shadow stores
 * - no_product: no Product JSON-LD (not a product page, or the page hasn't loaded)
 * - stale_page: the JSON-LD describes another page (client-side navigation); reload and retry
 */
export function readProduct(page) {
  const store = shadowStoreFor(page.url);
  if (!store) return { ok: false, error: 'not_supported' };
  const here = new URL(page.url);

  // The page's own Product: the first one with a single Offer, else the first one at all (Vatan
  // often has no price in JSON-LD; the agent reads it from the page instead).
  const products = (page.ld ?? []).map(parse).flatMap((b) => flatten(b)).filter((n) => isType(n, 'Product') || isType(n, 'ProductGroup'));
  const singleOffer = (n) => {
    const offers = [].concat(n.offers ?? []);
    return offers.length === 1 && isType(offers[0], 'Offer') ? offers[0] : null;
  };
  const node = products.find(singleOffer) ?? products[0];
  if (!node) return { ok: false, error: 'no_product' };
  const offer = singleOffer(node);

  // JSON-LD left over from client-side navigation describes another product.
  let productUrl = new URL(`${here.origin}${here.pathname}`); // no query or fragment (tracking params)
  const declared = offer?.url ?? node.url;
  if (typeof declared === 'string') {
    let u = null;
    try {
      u = new URL(declared, here);
    } catch {
      /* unparseable: ignore it */
    }
    if (u) {
      if (!sameProduct(u, here)) return { ok: false, error: 'stale_page' };
      if (u.origin === here.origin) productUrl = new URL(`${u.origin}${u.pathname}`); // the store's canonical form
    }
  }

  const price = offer && offer.priceCurrency === 'TRY' ? toKurus(offer.price) : NaN;
  const seller = offer?.seller && typeof offer.seller === 'object' ? text(offer.seller.name, 200) : null;
  return {
    ok: true,
    purchase: {
      store,
      product_url: productUrl.href,
      title: text(node.name, 300) ?? text(page.title, 300),
      page_price: Number.isSafeInteger(price) && price > 0 ? price : null,
      currency: 'TRY',
      category: categoryOf(node),
      seller,
    },
  };
}
