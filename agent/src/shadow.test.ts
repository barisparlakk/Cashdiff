import { test } from 'node:test';
import assert from 'node:assert/strict';
import { shadowProducts } from './shadow.js';
import { normalizeUrl, productHash } from './normalize.js';

test('shadow purchases: Vatan and MediaMarkt only, normalized, hashed, deduplicated', () => {
  const known = [{ url: normalizeUrl('https://www.vatanbilgisayar.com/a.html'), hash: 'x', store: 'vatan' as const }];
  const out = shadowProducts(
    [
      { product_url: 'https://www.vatanbilgisayar.com/a.html?utm_source=x' }, // already in products.csv
      { product_url: 'https://www.mediamarkt.com.tr/tr/product/_ipad-1245606.html' },
      { product_url: 'https://www.mediamarkt.com.tr/tr/product/_ipad-1245606.html#reviews' }, // same product
      { product_url: 'https://www.hepsiburada.com/x-p-HB1' }, // the agent can't read it
      { product_url: 'not a url' },
    ],
    known,
  );
  const url = normalizeUrl('https://www.mediamarkt.com.tr/tr/product/_ipad-1245606.html');
  assert.deepEqual(out, [{ url, hash: productHash(url), store: 'mediamarkt' }]);
});
