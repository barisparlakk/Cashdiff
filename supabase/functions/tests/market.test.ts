import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CACHE_MS, coingeckoApi, dailyKurus, handle, lastDays, toKurus, type Deps } from '../market/handler.ts';

const DAY = 86_400_000;
const T0 = Date.UTC(2026, 11, 6, 13, 0, 0); // Dec 6, 13:00 UTC

function deps(opts: { keys?: Deps['keys']; priceOk?: boolean; chartOk?: boolean; price?: unknown; now?: number } = {}) {
  const calls: { url: string; headers: Headers }[] = [];
  let now = opts.now ?? T0;
  const fetch = (async (input: string, init: RequestInit = {}) => {
    calls.push({ url: String(input), headers: new Headers(init.headers) });
    if (String(input).includes('/simple/price')) {
      const body = opts.price ?? { 'usd-coin': { try: 50.95, last_updated_at: T0 / 1000 } };
      return new Response(JSON.stringify(body), { status: opts.priceOk === false ? 429 : 200 });
    }
    if (String(input).includes('/market_chart')) {
      const prices = [
        [T0 - 2 * DAY - 13 * 3_600_000, 50.32], // Dec 4, 00:00
        [T0 - DAY - 13 * 3_600_000, 50.61], // Dec 5, 00:00
        [T0 - 13 * 3_600_000, 50.9], // Dec 6, 00:00
        [T0 - 60_000, 50.93], // Dec 6, 12:59 (the latest point)
      ];
      return new Response(JSON.stringify({ prices }), { status: opts.chartOk === false ? 500 : 200 });
    }
    throw new Error('unexpected ' + input);
  }) as typeof fetch;
  const d: Deps = { keys: opts.keys ?? {}, fetch, now: () => now, cache: {} };
  return { calls, d, setNow: (n: number) => (now = n) };
}

const get = (q = '') => new Request(`https://proj.supabase.co/functions/v1/market${q}`);

test('rate now and per day in kuruş per USDC, with CoinGecko attribution', async () => {
  const { d } = deps();
  const res = await handle(get('?days=3'), d);
  assert.equal(res.status, 200);
  assert.equal(res.headers.get('cache-control'), 'public, max-age=300');
  assert.deepEqual(await res.json(), {
    kurus_per_usdc: 5095,
    at: '2026-12-06T13:00:00.000Z',
    history: [
      { day: '2026-12-04', kurus_per_usdc: 5032 },
      { day: '2026-12-05', kurus_per_usdc: 5061 },
      { day: '2026-12-06', kurus_per_usdc: 5095 }, // today = the current price
    ],
    attribution: { text: 'Data provided by CoinGecko', url: 'https://www.coingecko.com/en/coins/usd-coin' },
  });
});

test('CoinGecko is always asked for 365 days; bad values are a 400 without a call', async () => {
  const { calls, d } = deps();
  await handle(get(), d);
  assert.ok(calls.some((c) => c.url.includes('days=365&interval=daily')));
  for (const q of ['?days=0', '?days=366', '?days=2.5', '?days=abc']) {
    const x = deps();
    const res = await handle(get(q), x.d);
    assert.equal(res.status, 400, q);
    assert.equal((await res.json()).error, 'bad_input');
    assert.equal(x.calls.length, 0);
  }
});

test('the key picks the host and header; no key means keyless', () => {
  assert.deepEqual(coingeckoApi({ pro: 'p', demo: 'd' }), { base: 'https://pro-api.coingecko.com/api/v3', headers: { 'x-cg-pro-api-key': 'p' } });
  assert.deepEqual(coingeckoApi({ demo: 'd' }), { base: 'https://api.coingecko.com/api/v3', headers: { 'x-cg-demo-api-key': 'd' } });
  assert.deepEqual(coingeckoApi({}), { base: 'https://api.coingecko.com/api/v3', headers: {} });
});

test('the pro key is sent as a header, never in the URL or the answer', async () => {
  const { calls, d } = deps({ keys: { pro: 'secret-key' } });
  const res = await handle(get(), d);
  for (const c of calls) {
    assert.ok(c.url.startsWith('https://pro-api.coingecko.com/api/v3/'));
    assert.equal(c.headers.get('x-cg-pro-api-key'), 'secret-key');
    assert.ok(!c.url.includes('secret-key'));
  }
  assert.ok(!(await res.text()).includes('secret-key'));
});

test('one cached answer for 5 minutes serves every days value', async () => {
  const { calls, d, setNow } = deps();
  await handle(get('?days=7'), d);
  await handle(get('?days=7'), d);
  assert.equal(calls.length, 2, 'second call came from the cache');
  for (let n = 1; n <= 365; n++) await handle(get(`?days=${n}`), d);
  assert.equal(calls.length, 2, 'cycling days costs no CoinGecko calls');
  setNow(T0 + CACHE_MS);
  await handle(get('?days=7'), d);
  assert.equal(calls.length, 4, 'refetched after 5 minutes');
});

test('days slices the history to the last N UTC days, today included', async () => {
  const { d } = deps();
  const days = async (q: string) => (await (await handle(get(q), d)).json()).history.map((h: { day: string }) => h.day);
  assert.deepEqual(await days('?days=1'), ['2026-12-06']);
  assert.deepEqual(await days('?days=2'), ['2026-12-05', '2026-12-06']);
  assert.deepEqual(await days('?days=30'), ['2026-12-04', '2026-12-05', '2026-12-06']);
  const body = { kurus_per_usdc: 1, at: '2026-03-01T10:00:00.000Z', history: [{ day: '2026-02-27', kurus_per_usdc: 1 }, { day: '2026-02-28', kurus_per_usdc: 1 }, { day: '2026-03-01', kurus_per_usdc: 1 }], attribution: { text: '', url: '' } };
  assert.deepEqual(lastDays(body, 2).history.map((h) => h.day), ['2026-02-28', '2026-03-01'], 'across a month end');
});

test('CoinGecko down: the last answer is served if there is one, else 502', async () => {
  const ok = deps();
  await handle(get(), ok.d);
  const down = deps({ chartOk: false });
  down.d.cache = ok.d.cache;
  down.setNow(T0 + CACHE_MS + 1);
  const stale = await handle(get(), down.d);
  assert.equal(stale.status, 200);
  assert.equal((await stale.json()).kurus_per_usdc, 5095);

  for (const o of [{ chartOk: false }, { priceOk: false }, { price: { 'usd-coin': {} } }, { price: { 'usd-coin': { try: 0 } } }]) {
    const res = await handle(get(), deps(o).d);
    assert.equal(res.status, 502);
    assert.equal((await res.json()).error, 'upstream_failed');
  }
});

test('toKurus and dailyKurus skip junk and keep the last point of each UTC day', () => {
  assert.equal(toKurus(50.955), 5096);
  assert.equal(toKurus('50.95'), 5095);
  for (const v of [null, 'x', NaN, 0, -1, 20_000]) assert.equal(toKurus(v), null);
  assert.deepEqual(dailyKurus('nope'), []);
  assert.deepEqual(
    dailyKurus([[Date.UTC(2026, 10, 2, 23), 41], [Date.UTC(2026, 10, 1, 5), 40], 'junk', [Date.UTC(2026, 10, 2, 1), 42], [Date.UTC(2026, 10, 3), null]]),
    [
      { day: '2026-11-01', kurus_per_usdc: 4000 },
      { day: '2026-11-02', kurus_per_usdc: 4100 },
    ],
  );
});

test('CORS preflight and wrong method', async () => {
  const pre = await handle(new Request('https://proj.supabase.co/functions/v1/market', { method: 'OPTIONS' }), deps().d);
  assert.equal(pre.status, 204);
  assert.equal(pre.headers.get('access-control-allow-origin'), '*');
  assert.equal((await handle(new Request('https://proj.supabase.co/functions/v1/market', { method: 'POST' }), deps().d)).status, 405);
});
