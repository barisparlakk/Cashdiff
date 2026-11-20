// Shadow mode (docs/INTERFACES.md §10): which recorded real-store purchases the collector should read.
import { normalizeUrl, productHash } from './normalize.js';
import { storeForUrl, type StoreId } from './stores.js';

export type Product = { url: string; hash: string; store: StoreId };

/** Shadow-mode purchases from the last 30 days on stores the agent can read, so their later prices
 *  (the would-be payouts) get collected. URLs are normalized and hashed here, not by the extension. */
export function shadowProducts(rows: { product_url: string }[], known: Product[]): Product[] {
  const seen = new Set(known.map((p) => p.url));
  const out: Product[] = [];
  for (const r of rows) {
    let url: string;
    try {
      url = normalizeUrl(r.product_url);
    } catch {
      continue;
    }
    const store = storeForUrl(url);
    if ((store !== 'vatan' && store !== 'mediamarkt') || seen.has(url)) continue;
    seen.add(url);
    out.push({ url, hash: productHash(url), store });
  }
  return out;
}

