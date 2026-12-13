import { test } from 'node:test';
import assert from 'node:assert/strict';
import { COINGECKO, REFRESH_SECS, RateKeeper, coingeckoSource, combine, parseQuote, readQuotes, shouldPost } from './rate.js';

test('parseQuote accepts ticker strings and numbers, rejects junk', () => {
  assert.equal(parseQuote('50.80000000'), 50.8);
  assert.equal(parseQuote(50.74), 50.74);
  assert.equal(parseQuote('abc'), null);
  assert.equal(parseQuote(0), null);
  assert.equal(parseQuote(undefined), null);
});

test('combine: median in kuruş, needs two sources that agree within 2%', () => {
  assert.deepEqual(combine({ a: 50.8, b: 50.72, c: 50.74 }), { ok: true, kurusPerUsdc: 5074, spreadBps: 16, basis: 'exchange_median' });
  assert.deepEqual(combine({ a: 50.8, b: 50.7 }), { ok: true, kurusPerUsdc: 5075, spreadBps: 20, basis: 'exchange_median' });
  assert.equal(combine({ a: 50.8 }).ok, false, 'one source is not enough');
  const off = combine({ a: 50.8, b: 56 });
  assert.equal(off.ok, false);
  assert.equal(off.ok === false && off.reason, 'sources_disagree');
});

test('combine: CoinGecko is the rate when the exchanges agree with it within 2%', () => {
  assert.deepEqual(combine({ [COINGECKO]: 50.77, a: 50.8, b: 50.72 }), { ok: true, kurusPerUsdc: 5077, spreadBps: 16, basis: 'coingecko' });
  assert.equal(combine({ [COINGECKO]: 50.77, a: 50.8 }).ok, true, 'one exchange is enough to check CoinGecko');
  assert.equal(combine({ [COINGECKO]: 50.77 }).ok, false, 'CoinGecko alone is never trusted');
  const off = combine({ [COINGECKO]: 56, a: 50.8, b: 50.72 });
  assert.equal(off.ok === false && off.reason, 'sources_disagree');
  assert.deepEqual(combine({ a: 50.8, b: 50.72, c: 50.74 }), { ok: true, kurusPerUsdc: 5074, spreadBps: 16, basis: 'exchange_median' }, 'no CoinGecko: the exchanges');
});

test('coingeckoSource: pro key, demo key, or the keyless API', () => {
  assert.equal(coingeckoSource({ COINGECKO_API_KEY: 'k' }).headers?.['x-cg-pro-api-key'], 'k');
  assert.match(coingeckoSource({ COINGECKO_API_KEY: 'k' }).url, /^https:\/\/pro-api\.coingecko\.com\//);
  assert.equal(coingeckoSource({ COINGECKO_DEMO_API_KEY: 'd' }).headers?.['x-cg-demo-api-key'], 'd');
  assert.equal(coingeckoSource({}).headers, undefined);
  assert.equal(coingeckoSource({}).price({ 'usd-coin': { try: 50.77 } }), 50.77);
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

test('readQuotes reads CoinGecko with its key header', async () => {
  const seen: Record<string, string | undefined> = {};
  const q = await readQuotes(async (url, headers) => {
    if (url.includes('coingecko')) return (seen.key = headers?.['x-cg-demo-api-key'], { 'usd-coin': { try: 50.77 } });
    return { price: '50.80' };
  }, [coingeckoSource({ COINGECKO_DEMO_API_KEY: 'd' })]);
  assert.deepEqual(q, { [COINGECKO]: 50.77 });
  assert.equal(seen.key, 'd');
});

function fakes(opts: { canUpdate: boolean; poolRate: bigint; updatedTs?: number; coingecko?: number }) {
  const rows: any[] = [];
  const sent: bigint[] = [];
  const db = { from: () => ({ insert: async (r: any) => (rows.push(r), { error: null }) }) } as any;
  const chain = {
    pool: async () => ({ kurusPerUsdc: opts.poolRate, rateUpdatedTs: opts.updatedTs, maxRateChangeBps: 500 }),
    chainTime: async () => 1_800_000_000,
    canUpdateRate: () => opts.canUpdate,
    updateRate: async (k: bigint) => (sent.push(k), 'sig'),
  } as any;
  const get = async (url: string) =>
    url.includes('coingecko') ? (opts.coingecko == null ? null : { 'usd-coin': { try: opts.coingecko } }) : url.includes('btcturk') ? { data: [{ last: 50.74 }] } : { price: url.includes('USDC') ? '50.80' : '50.72' };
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

test('RateKeeper posts the CoinGecko rate when it can read it', async () => {
  const f = fakes({ canUpdate: true, poolRate: 5050n, updatedTs: 1_800_000_000 - 60, coingecko: 50.77 });
  await f.keeper.tick();
  assert.deepEqual(f.sent, [5077n]);
  assert.equal(f.rows[0].sources[COINGECKO], 50.77);
});
