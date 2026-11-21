// Shadow mode page reader (lib/product.js). Hepsiburada fixtures were captured from a normal browser on
// Nov 20 and trimmed to the Product structure; MediaMarkt and Vatan reuse the agent's page fixtures.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readProduct, sameProduct, shadowStoreFor, toKurus } from '../lib/product.js';

const json = (name) => JSON.parse(readFileSync(new URL(`./fixtures/${name}.json`, import.meta.url), 'utf8'));
const agentPage = (name, url) => {
  const html = readFileSync(new URL(`../../agent/src/fixtures/${name}.html`, import.meta.url), 'utf8');
  const ld = [...html.matchAll(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)].map((m) => m[1]);
  return { url, ld, title: '' };
};

test('stores: Vatan, MediaMarkt, Hepsiburada; not Trendyol or the demo store', () => {
  assert.equal(shadowStoreFor('https://www.vatanbilgisayar.com/x.html'), 'vatan');
  assert.equal(shadowStoreFor('https://www.mediamarkt.com.tr/tr/product/_x-1.html'), 'mediamarkt');
  assert.equal(shadowStoreFor('https://www.hepsiburada.com/x-p-HB1'), 'hepsiburada');
  assert.equal(shadowStoreFor('https://www.trendyol.com/x-p-1'), null);
  assert.equal(shadowStoreFor('https://demo.cashdiff.com/products/x'), null);
  assert.equal(shadowStoreFor('not a url'), null);
});

test('toKurus: schema and Turkish formats, integer math', () => {
  assert.equal(toKurus('1189.00'), 118900);
  assert.equal(toKurus('8399'), 839900);
  assert.equal(toKurus('1.189,90'), 118990);
  assert.equal(toKurus(27499), 2749900);
  assert.ok(Number.isNaN(toKurus('abc')));
});

test('Hepsiburada -p- page: price, category, seller; review products and tracking params ignored', () => {
  const r = readProduct(json('hepsiburada-p'));
  assert.equal(r.ok, true);
  assert.deepEqual(r.purchase, {
    store: 'hepsiburada',
    product_url: 'https://www.hepsiburada.com/anker-soundcore-r50i-tws-bluetooth-kablosuz-kulaklik-siyah-ios-ve-android-uyumlu-a3949-anker-turkiye-garantili-p-HBCV000049D0S5',
    title: 'Anker Soundcore R50i TWS Bluetooth Kablosuz Kulaklık Siyah - IOS ve Android Uyumlu - A3949 (Anker',
    page_price: 118900,
    currency: 'TRY',
    category: 'Telefon > Cep Telefonu Aksesuarları > Bluetooth Kulaklıklar',
    seller: 'Anker',
  });
});

test('Hepsiburada -pm- page: the canonical slug differs from the address bar, same product ID', () => {
  const r = readProduct(json('hepsiburada-pm'));
  assert.equal(r.ok, true);
  assert.equal(r.purchase.product_url, 'https://www.hepsiburada.com/apple-airpods-5-pm-HBC0000IOFSWY');
  assert.equal(r.purchase.page_price, 839900);
});

test('JSON-LD left from client-side navigation is rejected as stale', () => {
  const page = json('hepsiburada-p');
  page.url = 'https://www.hepsiburada.com/baska-urun-p-HBCV0000OTHER';
  assert.deepEqual(readProduct(page), { ok: false, error: 'stale_page' });
});

test('sameProduct compares the Hepsiburada product ID, elsewhere the path', () => {
  const u = (s) => new URL(s);
  assert.equal(sameProduct(u('https://h.com/a-pm-X1'), u('https://h.com/b-pm-X1')), true);
  assert.equal(sameProduct(u('https://h.com/a-p-X1'), u('https://h.com/a-p-X2')), false);
  assert.equal(sameProduct(u('https://v.com/a.html'), u('https://v.com/a.html')), true);
  assert.equal(sameProduct(u('https://v.com/a.html'), u('https://v.com/b.html')), false);
});

test('MediaMarkt ProductGroup inside a BuyAction: the shown variant, not the others', () => {
  const r = readProduct(agentPage('mediamarkt-productgroup', 'https://www.mediamarkt.com.tr/tr/product/_apple-11-inc-ipad-11nesil-a16-wi-fi-128-gb-tablet-mavi-md4a4tua-1245606.html'));
  assert.equal(r.ok, true);
  assert.equal(r.purchase.store, 'mediamarkt');
  assert.equal(r.purchase.page_price, 2749900);
  assert.match(r.purchase.title, /Mavi/);
});

test('Vatan page without a JSON-LD price: recorded with page_price null (the agent reads it)', () => {
  const r = readProduct(agentPage('vatan-tcl75', 'https://www.vatanbilgisayar.com/tcl-75c6k-75inc-189-cm-4k-uhd-google-miniled-tv-uydu-alicili.html'));
  assert.equal(r.ok, true);
  assert.equal(r.purchase.store, 'vatan');
  assert.equal(r.purchase.page_price, null);
  assert.equal(r.purchase.product_url, 'https://www.vatanbilgisayar.com/tcl-75c6k-75inc-189-cm-4k-uhd-google-miniled-tv-uydu-alicili.html');
  assert.match(r.purchase.title, /75/);
});

test('not a product page, or not a supported store', () => {
  assert.deepEqual(readProduct({ url: 'https://www.hepsiburada.com/ara?q=x', ld: ['{"@type":"WebSite"}'] }), { ok: false, error: 'no_product' });
  assert.deepEqual(readProduct({ url: 'https://www.trendyol.com/x-p-1', ld: [] }), { ok: false, error: 'not_supported' });
});
