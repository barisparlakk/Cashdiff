import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Firecrawl, fetchPage, firecrawlConfigFromEnv, FIRECRAWL_BASE, MAX_SHELL_CHARS, type FirecrawlConfig } from './firecrawl.js';
import { politeFetch, robotsFromFallback, setRobotsFallback, type FetchResult } from './http.js';

const CFG: FirecrawlConfig = { apiKey: 'fc-test', baseUrl: FIRECRAWL_BASE, maxPerDay: 2 };
const PRICED = '<html><script type="application/ld+json">{"price": 1}</script></html>';
const hasPrice = (html: string) => html.includes('"price"');

function fakeApi(reply: { status?: number; body?: unknown; throws?: boolean }) {
  const calls: { url: string; body: any; auth: string | null }[] = [];
  const f = (async (url: RequestInfo | URL, init: RequestInit = {}) => {
    calls.push({ url: String(url), body: JSON.parse(String(init.body)), auth: new Headers(init.headers).get('authorization') });
    if (reply.throws) throw new Error('getaddrinfo ENOTFOUND');
    return new Response(JSON.stringify(reply.body), { status: reply.status ?? 200 });
  }) as typeof globalThis.fetch;
  return { f, calls };
}
const page = (rawHtml: string, statusCode = 200) => ({ success: true, data: { rawHtml, metadata: { statusCode } } });

test('config: off without a key, default budget, custom values', () => {
  assert.equal(firecrawlConfigFromEnv({}), null);
  assert.equal(firecrawlConfigFromEnv({ FIRECRAWL_API_KEY: '  ' }), null);
  assert.deepEqual(firecrawlConfigFromEnv({ FIRECRAWL_API_KEY: 'k' }), { apiKey: 'k', baseUrl: FIRECRAWL_BASE, maxPerDay: 15 });
  assert.deepEqual(firecrawlConfigFromEnv({ FIRECRAWL_API_KEY: 'k', FIRECRAWL_MAX_PER_DAY: '0', FIRECRAWL_BASE_URL: 'http://x/' }), {
    apiKey: 'k',
    baseUrl: 'http://x',
    maxPerDay: 0,
  });
});

test('scrape: asks for fresh raw HTML from Turkey and returns it', async () => {
  const { f, calls } = fakeApi({ body: page(PRICED) });
  const r = await new Firecrawl(CFG, f).fetch('https://www.trendyol.com/x-p-1');
  assert.deepEqual(r, { ok: true, status: 200, html: PRICED });
  assert.equal(calls[0].url, `${FIRECRAWL_BASE}/v2/scrape`);
  assert.equal(calls[0].auth, 'Bearer fc-test');
  assert.deepEqual(calls[0].body.formats, ['rawHtml']);
  assert.equal(calls[0].body.maxAge, 0);
  assert.equal(calls[0].body.location.country, 'TR');
});

test('scrape: the target page status counts, not the API status', async () => {
  const { f } = fakeApi({ body: page('<html>not found</html>', 404) });
  const r = await new Firecrawl(CFG, f).fetch('https://www.trendyol.com/gone');
  assert.equal(r.ok, false);
  assert.equal(!r.ok && r.status, 404);
});

test('scrape: API errors and network errors never throw', async () => {
  const credits = await new Firecrawl(CFG, fakeApi({ status: 402, body: { success: false, error: 'Insufficient credits' } }).f).fetch('https://a.com/p');
  assert.deepEqual(credits, { ok: false, stage: 'http', status: null, error: 'firecrawl: Insufficient credits' });
  const down = await new Firecrawl(CFG, fakeApi({ throws: true }).f).fetch('https://a.com/p');
  assert.equal(down.ok, false);
  assert.match(!down.ok ? down.error : '', /ENOTFOUND/);
});

test('scrape: daily budget, reset the next day', async () => {
  let day = '2026-11-27';
  const { f, calls } = fakeApi({ body: page(PRICED) });
  const fc = new Firecrawl(CFG, f, () => day);
  await fc.fetch('https://a.com/1');
  await fc.fetch('https://a.com/2');
  const third = await fc.fetch('https://a.com/3');
  assert.equal(third.ok, false);
  assert.equal(calls.length, 2);
  day = '2026-11-28';
  assert.equal(fc.usedToday, 0);
  assert.equal((await fc.fetch('https://a.com/4')).ok, true);
});

// fetchPage: which direct results go to Firecrawl.
function setup(direct: FetchResult, api = fakeApi({ body: page(PRICED) })) {
  const fc = new Firecrawl(CFG, api.f);
  const deps = { direct: async () => direct, wait: async () => {} };
  return { run: (url = 'https://www.trendyol.com/x-p-1', withFc: Firecrawl | null = fc) => fetchPage(url, hasPrice, withFc, deps), calls: api.calls };
}
const blocked403: FetchResult = { ok: false, stage: 'http', status: 403, error: 'HTTP 403' };

test('fetchPage: a priced direct page never calls Firecrawl', async () => {
  const s = setup({ ok: true, status: 200, html: PRICED });
  assert.equal((await s.run()).via, 'direct');
  assert.equal(s.calls.length, 0);
});

test('fetchPage: blocked (403) direct fetch is rescued by Firecrawl', async () => {
  const s = setup(blocked403);
  const r = await s.run();
  assert.equal(r.via, 'firecrawl');
  assert.equal(r.ok && r.html, PRICED);
});

test('fetchPage: page without a price (JS-rendered) is retried through Firecrawl', async () => {
  const s = setup({ ok: true, status: 200, html: '<div id="app"></div>' });
  assert.equal((await s.run()).via, 'firecrawl');
});

test('fetchPage: a full product page without a price (out of stock) is not sent to Firecrawl', async () => {
  const s = setup({ ok: true, status: 200, html: `<html>${'x'.repeat(MAX_SHELL_CHARS)}</html>` });
  assert.equal((await s.run()).via, 'direct');
  assert.equal(s.calls.length, 0);
});

test('fetchPage: robots.txt refusals, gone pages, the demo store and no key stay direct', async () => {
  const robots = setup({ ok: false, stage: 'robots', status: null, error: 'disallowed by robots.txt' });
  assert.equal((await robots.run()).via, 'direct');
  const gone = setup({ ok: false, stage: 'http', status: 404, error: 'HTTP 404' });
  assert.equal((await gone.run()).via, 'direct');
  const demo = setup(blocked403);
  assert.equal((await demo.run('http://localhost:3001/p/1')).via, 'direct');
  const off = setup(blocked403);
  assert.equal((await off.run(undefined, null)).via, 'direct');
  assert.equal(robots.calls.length + gone.calls.length + demo.calls.length + off.calls.length, 0);
});

test('fetchPage: when Firecrawl fails too, the direct error is kept with its reason', async () => {
  const s = setup(blocked403, fakeApi({ status: 429, body: { success: false, error: 'Rate limit exceeded' } }));
  const r = await s.run();
  assert.equal(r.ok, false);
  assert.equal(!r.ok && r.status, 403);
  assert.equal(!r.ok && r.error, 'HTTP 403; firecrawl: Rate limit exceeded');
});

// robots.txt through the fallback: read and obeyed, never skipped.
test('robotsFromFallback: plain robots.txt is parsed and obeyed', () => {
  const rules = robotsFromFallback('https://s.com/robots.txt', { ok: true, status: 200, html: 'User-agent: *\nDisallow: /cart\n' });
  assert.notEqual(rules, 'unavailable');
  if (rules === 'unavailable') return;
  assert.equal(rules.isAllowed('https://s.com/cart', 'CashDiffBot'), false);
  assert.equal(rules.isAllowed('https://s.com/p/1', 'CashDiffBot'), true);
});

test('robotsFromFallback: a bot-wall HTML page or an error stays unavailable; 404 means allow all', () => {
  const html = robotsFromFallback('https://s.com/robots.txt', { ok: true, status: 200, html: '<html><body>Access denied</body></html>' });
  assert.equal(html, 'unavailable');
  const noRules = robotsFromFallback('https://s.com/robots.txt', { ok: true, status: 200, html: 'Sitemap: https://s.com/sitemap.xml' });
  assert.equal(noRules, 'unavailable');
  const err = robotsFromFallback('https://s.com/robots.txt', { ok: false, stage: 'http', status: null, error: 'firecrawl: down' });
  assert.equal(err, 'unavailable');
  const missing = robotsFromFallback('https://s.com/robots.txt', { ok: false, stage: 'http', status: 404, error: 'HTTP 404' });
  assert.notEqual(missing, 'unavailable');
});

test('politeFetch: a blocked robots.txt is read through the fallback, and its Disallow still wins', async () => {
  const real = globalThis.fetch;
  const pageCalls: string[] = [];
  globalThis.fetch = (async (url: RequestInfo | URL) => {
    if (String(url).endsWith('/robots.txt')) return new Response('denied', { status: 403 });
    pageCalls.push(String(url));
    return new Response(PRICED, { status: 200 });
  }) as typeof globalThis.fetch;
  try {
    setRobotsFallback(async () => ({ ok: true, status: 200, html: 'User-agent: *\nDisallow: /private/\n' }));
    const allowed = await politeFetch('https://blocked-robots.test/p/1');
    assert.equal(allowed.ok, true);
    const denied = await politeFetch('https://blocked-robots.test/private/2');
    assert.deepEqual(denied, { ok: false, stage: 'robots', status: null, error: 'disallowed by robots.txt' });
    assert.deepEqual(pageCalls, ['https://blocked-robots.test/p/1']);

    setRobotsFallback(null); // no fallback: back to "don't crawl what we can't check"
    const off = await politeFetch('https://blocked-robots.test/p/1');
    assert.equal(!off.ok && off.error, 'robots.txt unavailable');
  } finally {
    globalThis.fetch = real;
    setRobotsFallback(null);
  }
});
