import { test } from 'node:test';
import assert from 'node:assert/strict';
import { RATE_SOURCES, REFRESH_SECS, RateKeeper, coingeckoSource, combine, parseQuote, readQuotes, shouldPost } from './rate.js';

test('parseQuote accepts ticker strings and numbers, rejects junk', () => {
  assert.equal(parseQuote('50.80000000'), 50.8);
  assert.equal(parseQuote(50.74), 50.74);
  assert.equal(parseQuote('abc'), null);
  assert.equal(parseQuote(0), null);
  assert.equal(parseQuote(undefined), null);
});

test('combine: median in kuruş, needs two sources that agree within 2%', () => {
  assert.deepEqual(combine({ a: 50.8, b: 50.72, c: 50.74 }), { ok: true, kurusPerUsdc: 5074, spreadBps: 16 });
  assert.deepEqual(combine({ a: 50.8, b: 50.7 }), { ok: true, kurusPerUsdc: 5075, spreadBps: 20 });
  assert.equal(combine({ a: 50.8 }).ok, false, 'one source is not enough');
  const off = combine({ a: 50.8, b: 56 });
  assert.equal(off.ok, false);
  assert.equal(off.ok === false && off.reason, 'sources_disagree');
});

test('shouldPost: on a 0.1% move, on refresh, never past the program limit', () => {
  const now = 1_800_000_000;
  assert.deepEqual(shouldPost(5080, 4800, now - 60, now), { post: false, why: 'change_too_large' }, '5.8% > 5%');
  assert.equal(shouldPost(5080, 5070, now - 60, now).post, true, '0.2% move');
  assert.deepEqual(shouldPost(5071, 5070, now - 60, now), { post: false, why: 'unchanged' }, '0.02% and fresh');
  assert.deepEqual(shouldPost(5071, 5070, now - REFRESH_SECS, now), { post: true, why: 'refresh' });
  assert.equal(shouldPost(5071, 5070, null, now).post, true, 'unknown age: refresh');
  assert.equal(shouldPost(5080, 4800, now, now, 1000).post, true, 'a pool that allows 10%');
});

test('readQuotes leaves out failing sources', async () => {
  const q = await readQuotes(async (url) => {
    if (url.includes('btcturk')) throw new Error('down');
    return { price: url.includes('USDC') ? '50.80' : '50.72' };
  });
  assert.deepEqual(q, { binance_usdc_try: 50.8, binance_usdt_try: 50.72 });
});

test('coingeckoSource: pro host and key header with a key, public host without', () => {
  const pro = coingeckoSource('cg-key');
  assert.equal(pro.url, 'https://pro-api.coingecko.com/api/v3/simple/price?ids=usd-coin&vs_currencies=try');
  assert.deepEqual(pro.headers, { 'x-cg-pro-api-key': 'cg-key' });
  const pub = coingeckoSource();
  assert.equal(pub.url, 'https://api.coingecko.com/api/v3/simple/price?ids=usd-coin&vs_currencies=try');
  assert.equal(pub.headers, undefined);
  assert.equal(pub.price({ 'usd-coin': { try: 50.95 } }), 50.95);
  assert.equal(pub.price({}), undefined);
  assert.ok(RATE_SOURCES.some((s) => s.name === 'coingecko_usdc_try'), 'CoinGecko is one of the live sources');
});

test('readQuotes sends a source\'s headers and reads CoinGecko alongside the tickers', async () => {
  const seen: Record<string, unknown> = {};
  const sources = [RATE_SOURCES[0], coingeckoSource('cg-key')];
  const q = await readQuotes(async (url, headers) => {
    seen[url] = headers;
    return url.includes('coingecko') ? { 'usd-coin': { try: 50.95 } } : { price: '51.05' };
  }, sources);
  assert.deepEqual(q, { binance_usdc_try: 51.05, coingecko_usdc_try: 50.95 });
  assert.deepEqual(seen[sources[1].url], { 'x-cg-pro-api-key': 'cg-key' });
  assert.equal(seen[sources[0].url], undefined);
  assert.deepEqual(combine(q), { ok: true, kurusPerUsdc: 5100, spreadBps: 20 });
});

function fakes(opts: { canUpdate: boolean; poolRate: bigint; updatedTs?: number }) {
  const rows: any[] = [];
  const sent: bigint[] = [];
  const db = { from: () => ({ insert: async (r: any) => (rows.push(r), { error: null }) }) } as any;
  const chain = {
    pool: async () => ({ kurusPerUsdc: opts.poolRate, rateUpdatedTs: opts.updatedTs, maxRateChangeBps: 500 }),
    chainTime: async () => 1_800_000_000,
    canUpdateRate: () => opts.canUpdate,
    updateRate: async (k: bigint) => (sent.push(k), 'sig'),
  } as any;
  const get = async (url: string) => (url.includes('btcturk') ? { data: [{ last: 50.74 }] } : { price: url.includes('USDC') ? '50.80' : '50.72' });
  return { rows, sent, keeper: new RateKeeper(db, chain, () => {}, get) };
}

test('RateKeeper posts a moved rate and records it', async () => {
  const f = fakes({ canUpdate: true, poolRate: 5050n, updatedTs: 1_800_000_000 - 60 });
  await f.keeper.tick();
  assert.deepEqual(f.sent, [5074n]);
  assert.equal(f.rows[0].posted, true);
  assert.equal(f.rows[0].tx_signature, 'sig');
  assert.equal(f.rows[0].kurus_per_usdc, 5074);
});

test('RateKeeper only records while the program has no update_rate', async () => {
  const f = fakes({ canUpdate: false, poolRate: 5050n });
  await f.keeper.tick();
  assert.deepEqual(f.sent, []);
  assert.equal(f.rows[0].skipped_reason, 'program_has_no_update_rate');
  assert.equal(f.rows[0].kurus_per_usdc, 5074);
});
