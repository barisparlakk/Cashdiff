// Fixtures are trimmed from live pages (Nov 18, 2026). vatan-tcl75 is the page where the LLM
// fallback picked a wrong amount (68.849 TL instead of 76.499 TL).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { extractWithSelector } from './selectors.js';
import { extractJsonLd } from './jsonld.js';

const fixture = (name: string) => readFileSync(new URL(`./fixtures/${name}.html`, import.meta.url), 'utf8');

test('Vatan: reads the detail price block, not the carousel or the installment line', () => {
  const html = fixture('vatan-tcl75');
  assert.equal(extractJsonLd(html), null, 'this page has no offers in JSON-LD, so the selector is needed');
  const r = extractWithSelector('vatan', html);
  assert.equal(r?.price, 7649900);
  assert.equal(r?.currency, 'TRY');
  assert.match(r?.title ?? '', /^TCL 75C6K 75inc 190 cm QD Miniled 4K UHD Google TV,Uydu Alıcılı$/);
});

test('Vatan: no detail block means no price (never falls back to other price spans)', () => {
  const html = '<div class="product-list__cost"><span class="product-list__price">799</span> <span class="product-list__currency">TL</span></div>';
  assert.equal(extractWithSelector('vatan', html), null);
});

test('Amazon: reads the price to pay, not the strikethrough list price', () => {
  const r = extractWithSelector('amazon', fixture('amazon'));
  assert.equal(r?.price, 14900);
  assert.equal(r?.currency, 'TRY');
  assert.match(r?.title ?? '', /^Babilden iPhone 17e/);
});

test('Amazon: a list price inside the core price block is skipped too', () => {
  const html = `<div id="corePrice_feature_div">
    <span class="a-price a-text-price" data-a-strike="true"><span class="a-offscreen">1.299,00TL</span></span>
    <span class="a-price aok-align-center apex-pricetopay-value"><span class="a-offscreen">999,00TL</span></span></div>`;
  assert.equal(extractWithSelector('amazon', html)?.price, 99900);
});

test('Amazon: a price without a TL marker is rejected', () => {
  const html = '<div id="corePrice_feature_div"><span class="a-price apex-pricetopay-value"><span class="a-offscreen">$19.99</span></span></div>';
  assert.equal(extractWithSelector('amazon', html), null);
});

test('stores without a selector return null', () => {
  assert.equal(extractWithSelector('mediamarkt', fixture('vatan-tcl75')), null);
  assert.equal(extractWithSelector('demo', fixture('amazon')), null);
});

test('JSON-LD: a variant\'s offer is never taken as the product\'s price', () => {
  const html = `<script type="application/ld+json">${JSON.stringify({
    '@type': 'Product',
    name: 'TCL 75C6K',
    hasVariant: [{ '@type': 'Product', name: 'TCL 65C6K', offers: { '@type': 'Offer', price: '68849', priceCurrency: 'TRY' } }],
  })}</script>`;
  assert.equal(extractJsonLd(html), null);
});
