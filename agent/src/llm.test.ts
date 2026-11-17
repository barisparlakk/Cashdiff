import { test } from 'node:test';
import assert from 'node:assert/strict';
import { extractWithLlm, llmConfigFromEnv, GEMINI_OPENAI_BASE, type LlmConfig } from './llm.js';
import { pageExcerpt } from './pagetext.js';
import { decodeEntities } from './jsonld.js';

// Shaped like a real Amazon.com.tr product page: price split across spans, many other amounts.
const PAGE = `<!doctype html><html><head>
<title>DURACELL BASIC AA Alkalin Kalem Pil (10'lu Paket) : Amazon.com.tr: Elektronik</title>
<script>var price = "999,00 TL"; window.tracking = {}</script>
<style>.a-price { color: red }</style>
</head><body>
<h1 id="title"><span>DURACELL BASIC AA Alkalin Kalem Pil (10'lu Paket)</span></h1>
<div id="corePrice"><span class="a-offscreen">389,00 TL</span><span aria-hidden="true">389<span>,</span>00 TL</span></div>
<div>Liste fiyatı: <s>449,00 TL</s></div>
<div>ÜCRETSİZ teslimat 20 Kasım&nbsp;Cuma</div>
<div>Stokta var</div><button>Sepete Ekle</button>
<div>Peşin Fiyatına 3 x 129,67 TL</div>
<div>Kampanyalar 600TL se&ccedil;ili &uuml;r&uuml;n</div>
</body></html>`;

type Call = { url: string; body: any; auth: string | null };

function fakeModel(reply: unknown, opts: { status?: number; throws?: boolean } = {}) {
  const calls: Call[] = [];
  const fakeFetch: typeof globalThis.fetch = (async (url: RequestInfo | URL, init: RequestInit = {}) => {
    calls.push({ url: String(url), body: JSON.parse(String(init.body)), auth: new Headers(init.headers).get('authorization') });
    if (opts.throws) throw new Error('getaddrinfo ENOTFOUND');
    const content = typeof reply === 'string' ? reply : JSON.stringify(reply);
    return new Response(JSON.stringify({ choices: [{ message: { content } }] }), { status: opts.status ?? 200 });
  }) as typeof fetch;
  const cfg: LlmConfig = { baseUrl: 'https://llm.test/v1', apiKey: 'key-123', model: 'test-model', fetch: fakeFetch };
  return { cfg, calls };
}

test('excerpt: drops scripts/styles, keeps title and the text around TL amounts, decodes entities', () => {
  const e = pageExcerpt(PAGE);
  assert.match(e.text, /^TITLE: DURACELL BASIC AA/);
  assert.ok(e.text.includes('389,00 TL'));
  assert.ok(!e.text.includes('999,00 TL'), 'amounts inside <script> are not page text');
  assert.ok(!e.text.includes('color: red'));
  assert.ok(e.text.includes('20 Kasım Cuma') && e.text.includes('seçili ürün'), 'entities decoded');
  assert.ok(e.text.length < 2000);
});

test('decodeEntities handles named, numeric and semicolon-less numeric entities', () => {
  assert.equal(decodeEntities('Vatan Bilgisayar&#39da &amp; &uuml;r&uuml;n&nbsp;x &#x130;'), "Vatan Bilgisayar'da & ürün x İ");
});

test('accepts a price that appears verbatim on the page; kuruş computed by us', async () => {
  const { cfg, calls } = fakeModel({ found: true, price_text: '389,00 TL', in_stock: true, title: 'Duracell AA 10' });
  const r = await extractWithLlm(PAGE, cfg);
  assert.deepEqual(r, { ok: true, price: { price: 38900, currency: 'TRY', inStock: true, seller: null, title: 'Duracell AA 10' } });

  const call = calls[0];
  assert.equal(call.url, 'https://llm.test/v1/chat/completions');
  assert.equal(call.auth, 'Bearer key-123');
  assert.equal(call.body.model, 'test-model');
  assert.equal(call.body.temperature, 0);
  assert.equal(call.body.messages[0].role, 'system');
  assert.ok(call.body.messages[1].content.includes('389,00 TL'), 'the model sees the excerpt, not the whole page');
  assert.ok(call.body.messages[1].content.length < 2000);
});

test('rejects a price the model invented (not on the page)', async () => {
  const { cfg } = fakeModel({ found: true, price_text: '349,00 TL', in_stock: true });
  assert.deepEqual(await extractWithLlm(PAGE, cfg), { ok: false, reason: 'price_text not found verbatim on page' });
});

test('rejects a reformatted price (must be copied exactly)', async () => {
  const { cfg } = fakeModel({ found: true, price_text: '389.00 TL' });
  assert.equal((await extractWithLlm(PAGE, cfg)).ok, false);
});

test('rejects text without a TL marker, and implausible amounts', async () => {
  assert.deepEqual(await extractWithLlm(PAGE, fakeModel({ found: true, price_text: '389,00' }).cfg), { ok: false, reason: 'price_text has no TL marker' });
  const tiny = PAGE.replace('Stokta var', 'Hediye 0,50 TL');
  const r = await extractWithLlm(tiny, fakeModel({ found: true, price_text: '0,50 TL' }).cfg);
  assert.equal(r.ok, false);
});

test('tolerates JSON in code fences; missing in_stock becomes null; falls back to the page title', async () => {
  const { cfg } = fakeModel('Here you go:\n```json\n{"found": true, "price_text": "389,00 TL"}\n```');
  const r = await extractWithLlm(PAGE, cfg);
  assert.ok(r.ok);
  assert.equal(r.ok && r.price.inStock, null);
  assert.match((r.ok && r.price.title) || '', /^DURACELL/);
});

test('found:false, garbage, HTTP errors and network errors → { ok: false } with a reason (never throws)', async () => {
  assert.deepEqual(await extractWithLlm(PAGE, fakeModel({ found: false, price_text: null }).cfg), { ok: false, reason: 'llm found no price' });
  assert.deepEqual(await extractWithLlm(PAGE, fakeModel('I think it costs about 389 lira').cfg), { ok: false, reason: 'llm returned no JSON' });
  assert.deepEqual(await extractWithLlm(PAGE, fakeModel({}, { status: 429 }).cfg), { ok: false, reason: 'llm http 429' });
  const net = await extractWithLlm(PAGE, fakeModel({}, { throws: true }).cfg);
  assert.equal(net.ok, false);
  assert.match(!net.ok ? net.reason : '', /ENOTFOUND/);
});

test('pages without any TL amount are skipped without calling the model', async () => {
  const { cfg, calls } = fakeModel({ found: true, price_text: '1 TL' });
  const r = await extractWithLlm('<html><title>x</title><body>Sayfa bulunamadı</body></html>', cfg);
  assert.deepEqual(r, { ok: false, reason: 'no TL amounts on page' });
  assert.equal(calls.length, 0);
});

test('config from env: off unless key and model are set; Gemini is the default endpoint', () => {
  assert.equal(llmConfigFromEnv({}), null);
  assert.equal(llmConfigFromEnv({ LLM_API_KEY: 'k' }), null);
  assert.deepEqual(llmConfigFromEnv({ LLM_API_KEY: 'k', LLM_MODEL: 'm' }), { baseUrl: GEMINI_OPENAI_BASE, apiKey: 'k', model: 'm' });
  assert.equal(llmConfigFromEnv({ LLM_API_KEY: 'k', LLM_MODEL: 'm', LLM_BASE_URL: 'https://api.deepseek.com/' })?.baseUrl, 'https://api.deepseek.com');
});
