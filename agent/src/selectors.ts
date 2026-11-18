// Store-specific HTML selectors: a deterministic read of the main price block, tried after
// JSON-LD and before the LLM. Each one is anchored on the block that holds the product's own
// price, so recommendations, accessories, variants and installment amounts can't be picked up.
// Stored with source = 'embedded'. Checked against live pages on Nov 18.
import type { StoreId } from './stores.js';
import { decodeEntities, type ExtractedPrice } from './jsonld.js';
import { toKurus } from './price.js';

// How far past the anchor we look. Small on purpose: the price sits right inside it.
const VATAN_WINDOW = 400;
const AMAZON_WINDOW = 4000;

/** Vatan: <div class="product-detail-price-big"><span class="product-list__price">76.499</span>
 *  <span class="product-list__currency">TL</span>. The same price class is reused in the
 *  "Bu Ürünü Alanlar" carousel, so we only read it inside the detail block. */
function vatan(html: string): ExtractedPrice | null {
  const at = html.indexOf('class="product-detail-price-big"');
  if (at < 0) return null;
  const block = html.slice(at, at + VATAN_WINDOW);
  const m = block.match(/class="product-list__price"\s*>([^<]+)<\/span>\s*<span class="product-list__currency"\s*>\s*(TL|TRY|₺)\s*</);
  if (!m) return null;
  const price = toKurus(m[1]);
  if (price === null) return null;
  const h1 = html.match(/<h1 class="product-list__product-name"\s*>([\s\S]*?)<\/h1>/)?.[1];
  return { price, currency: 'TRY', inStock: null, seller: 'Vatan Bilgisayar', title: h1 ? decodeEntities(h1) : null };
}

/** Amazon: inside #corePrice_feature_div, the "price to pay" span's a-offscreen text ("149,00TL").
 *  List prices (strikethrough) and per-unit prices use other classes and are ignored. */
function amazon(html: string): ExtractedPrice | null {
  const at = html.indexOf('id="corePrice_feature_div"');
  if (at < 0) return null;
  const block = html.slice(at, at + AMAZON_WINDOW);
  const m = block.match(/class="[^"]*apex-pricetopay-value[^"]*"[^>]*>\s*<span class="a-offscreen">([^<]+)</);
  if (!m || !/(TL|TRY|₺)/.test(m[1])) return null;
  const price = toKurus(m[1]);
  if (price === null) return null;
  const title = html.match(/id="productTitle"[^>]*>([\s\S]*?)<\/span>/)?.[1];
  return { price, currency: 'TRY', inStock: null, seller: null, title: title ? decodeEntities(title) : null };
}

const SELECTORS: Partial<Record<StoreId, (html: string) => ExtractedPrice | null>> = { vatan, amazon };

export function extractWithSelector(store: StoreId, html: string): ExtractedPrice | null {
  return SELECTORS[store]?.(html) ?? null;
}
