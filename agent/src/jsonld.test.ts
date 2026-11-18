// Fixtures are the ld+json blocks from real product pages (Nov 14, 2026), with reviews removed.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { extractJsonLd } from './jsonld.js';

const fixture = (name: string) => readFileSync(new URL(`./fixtures/${name}.html`, import.meta.url), 'utf8');

test('Trendyol product page', () => {
  assert.deepEqual(extractJsonLd(fixture('trendyol')), {
    price: 15999900,
    currency: 'TRY',
    inStock: true,
    seller: null,
    title: 'Apple iPhone 18 Pro Max 512GB Burgundy',
  });
});

test('Vatan product page (decodes HTML entities in the title)', () => {
  const r = extractJsonLd(fixture('vatan'));
  assert.equal(r?.price, 179900);
  assert.equal(r?.currency, 'TRY');
  assert.equal(r?.inStock, true);
  assert.match(r?.title ?? '', /^CASIO FX-991ES PLUS SİYAH/);
});

test('MediaMarkt product page (Product nested inside a BuyAction)', () => {
  const r = extractJsonLd(fixture('mediamarkt'));
  assert.equal(r?.price, 129900);
  assert.equal(r?.currency, 'TRY');
  assert.equal(r?.inStock, true);
});

test('@graph, arrays and AggregateOffer', () => {
  const html = `<script type="application/ld+json">${JSON.stringify({
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'WebPage' },
      { '@type': ['Product'], name: 'Kulaklık &amp; Kılıf', offers: [{ '@type': 'AggregateOffer', lowPrice: '2.150,00', priceCurrency: 'try', availability: 'http://schema.org/OutOfStock' }] },
    ],
  })}</script>`;
  assert.deepEqual(extractJsonLd(html), { price: 215000, currency: 'TRY', inStock: false, seller: null, title: 'Kulaklık & Kılıf' });
});

test('raw control characters inside strings (seen on Vatan) are tolerated', () => {
  const html = `<script type="application/ld+json">\r\n{"@type":"Product","name":"iPhone 15","description":"line one\nline\ttwo","offers":{"price":"52999","priceCurrency":"TRY"}}\r\n</script>`;
  assert.equal(extractJsonLd(html)?.price, 5299900);
});

test('malformed blocks are skipped', () => {
  const html = `<script type="application/ld+json">{not json</script>
<script type="application/ld+json">{"@type":"Product","offers":{"price":99.9,"priceCurrency":"TRY","seller":{"name":"Satıcı A"}}}</script>`;
  assert.deepEqual(extractJsonLd(html), { price: 9990, currency: 'TRY', inStock: null, seller: 'Satıcı A', title: null });
});

test('MediaMarkt ProductGroup: the group\'s own offer, not the first variant', () => {
  const r = extractJsonLd(fixture('mediamarkt-productgroup'));
  assert.equal(r?.price, 2749900);
  assert.match(r?.title ?? '', /Mavi MD4A4TU\/A$/);
});
