// Build a candidate product list from stores' own category pages and sitemaps (robots.txt respected).
// Usage: npm run discover > candidates.csv   (review it, then copy rows into products.csv)
import { politeFetch, delayFor, sleep } from './http.js';
import { normalizeUrl } from './normalize.js';

const PER_CATEGORY = 7;

// Vatan: category listing pages; product links are top-level *.html paths.
const VATAN_CATEGORIES: Record<string, string> = {
  telefon: '/cep-telefonu-modelleri/',
  laptop: '/notebook/',
  tablet: '/tabletler/',
  'akilli-saat': '/akilli-saatler/',
  kulaklik: '/kulaklik/',
  monitor: '/bilgisayar-monitorleri/',
  televizyon: '/televizyon/',
  'robot-supurge': '/robot-supurgeler/',
  'kahve-makinesi': '/kahve-makinesi/',
  oyun: '/playstation/',
};

// MediaMarkt: product sitemap, bucketed by keywords in the URL slug.
const MM_SITEMAPS = ['https://www.mediamarkt.com.tr/sitemaps/sitemap-productdetailspages-000.xml', 'https://www.mediamarkt.com.tr/sitemaps/sitemap-productdetailspages-001.xml'];
const MM_KEYWORDS: [string, RegExp][] = [
  ['telefon', /iphone|galaxy-s|galaxy-a|redmi-note|akilli-telefon/],
  ['laptop', /laptop|notebook|macbook/],
  ['tablet', /ipad|galaxy-tab|tablet/],
  ['kulaklik', /kulaklik|airpods|buds/],
  ['akilli-saat', /akilli-saat|apple-watch|galaxy-watch/],
  ['televizyon', /-tv-|televizyon|oled|qled/],
  ['oyun', /playstation|ps5|xbox|nintendo/],
];
const MM_ACCESSORY = /kordon|kayis|kilif|kapak|sarj|kablo|adaptor|koruyucu|stand|tutucu|cam-|ekran-koruyucu|uyumlu/;
const MM_PER_CATEGORY = 4;

const out: string[] = [];
const emit = (store: string, category: string, url: string) => out.push(`${store},${category},${normalizeUrl(url)}`);

async function vatan() {
  const origin = 'https://www.vatanbilgisayar.com';
  for (const [category, path] of Object.entries(VATAN_CATEGORIES)) {
    const res = await politeFetch(origin + path);
    if (!res.ok) {
      console.error(`vatan ${category}: ${res.error}`);
    } else {
      // Only the listing grid (class="product-list-link"), not header/promo links.
      const cards = [...res.html.matchAll(/<a\b[^>]*class="product-list-link"[^>]*>/g)].map((m) => m[0]);
      const hrefs = cards.map((a) => a.match(/href="([^"?#]+\.html)"/)?.[1]).filter((l): l is string => !!l);
      const links = [...new Set(hrefs.map((l) => new URL(l, origin).href))];
      links.slice(0, PER_CATEGORY).forEach((l) => emit('vatan', category, l));
      console.error(`vatan ${category}: ${links.length} found`);
    }
    await sleep(await delayFor(origin));
  }
}

async function mediamarkt() {
  const counts: Record<string, number> = {};
  for (const sitemap of MM_SITEMAPS) {
    const res = await politeFetch(sitemap);
    if (!res.ok) {
      console.error(`mediamarkt sitemap: ${res.error}`);
      continue;
    }
    for (const [, url] of res.html.matchAll(/<loc>([^<]+)<\/loc>/g)) {
      const slug = url.toLowerCase();
      if (MM_ACCESSORY.test(slug)) continue;
      const hit = MM_KEYWORDS.find(([, re]) => re.test(slug));
      if (!hit || (counts[hit[0]] ?? 0) >= MM_PER_CATEGORY) continue;
      counts[hit[0]] = (counts[hit[0]] ?? 0) + 1;
      emit('mediamarkt', hit[0], url);
    }
    await sleep(await delayFor('https://www.mediamarkt.com.tr'));
  }
  console.error(`mediamarkt: ${JSON.stringify(counts)}`);
}

async function amazon() {
  const res = await politeFetch('https://www.amazon.com.tr/gp/bestsellers/electronics');
  if (!res.ok) return console.error(`amazon: ${res.error}`);
  const asins = [...new Set([...res.html.matchAll(/\/dp\/([A-Z0-9]{10})/g)].map((m) => m[1]))].slice(0, 10);
  asins.forEach((a) => emit('amazon', 'elektronik', `https://www.amazon.com.tr/dp/${a}`));
  console.error(`amazon: ${asins.length} found`);
}

await Promise.all([vatan(), mediamarkt(), amazon()]);
console.log('store,category,url');
console.log(out.sort().join('\n'));
