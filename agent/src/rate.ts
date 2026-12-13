// Live TRY→USDC rate (docs/INTERFACES.md §11). Every 10 minutes the policy worker reads CoinGecko's
// USDC price in lira and public exchange tickers. CoinGecko's price is the rate, as long as the
// exchanges agree with it within 2%; if CoinGecko can't be read, the exchanges' median is used.
// The rate goes to the pool with `update_rate` when it moved enough or the last update is getting
// old. Every read is recorded in `fx_rates`.
// The decisions are pure functions (tested in rate.test.ts); RateKeeper does the I/O.
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Chain } from './chain.js';

export const RATE_EVERY_SECS = 10 * 60;
export const MIN_SOURCES = 2;
export const MAX_SPREAD_BPS = 200; // sources more than 2% apart: something is off, skip the round
export const MIN_MOVE_BPS = 10; // post when the rate moved ≥ 0.1% ...
export const REFRESH_SECS = 30 * 60; // ... or the pool's rate is ≥ 30 min old (claims need < 1 h)
export const DEFAULT_MAX_CHANGE_BPS = 500; // the program's limit per update, if the pool doesn't say

type Source = { name: string; url: string; price: (body: any) => unknown; headers?: Record<string, string> };

export const COINGECKO = 'coingecko_usdc_try';

/**
 * CoinGecko's USDC price in lira. Uses COINGECKO_API_KEY (pro) or COINGECKO_DEMO_API_KEY when set,
 * the keyless public API otherwise: one call every 10 minutes fits any of them.
 */
export function coingeckoSource(env: Record<string, string | undefined> = process.env): Source {
  const path = '/simple/price?ids=usd-coin&vs_currencies=try';
  const price = (b: any) => b?.['usd-coin']?.try;
  if (env.COINGECKO_API_KEY) return { name: COINGECKO, url: `https://pro-api.coingecko.com/api/v3${path}`, headers: { 'x-cg-pro-api-key': env.COINGECKO_API_KEY }, price };
  if (env.COINGECKO_DEMO_API_KEY) return { name: COINGECKO, url: `https://api.coingecko.com/api/v3${path}`, headers: { 'x-cg-demo-api-key': env.COINGECKO_DEMO_API_KEY }, price };
  return { name: COINGECKO, url: `https://api.coingecko.com/api/v3${path}`, price };
}

/** Public exchange tickers, no API keys. USDT/TRY stands in for USDC/TRY (both track the dollar). */
export const EXCHANGE_SOURCES: Source[] = [
  { name: 'binance_usdc_try', url: 'https://api.binance.com/api/v3/ticker/price?symbol=USDCTRY', price: (b) => b?.price },
  { name: 'binance_usdt_try', url: 'https://api.binance.com/api/v3/ticker/price?symbol=USDTTRY', price: (b) => b?.price },
  { name: 'btcturk_usdt_try', url: 'https://api.btcturk.com/api/v2/ticker?pairSymbol=USDTTRY', price: (b) => b?.data?.[0]?.last },
];

/** Every source the keeper reads: CoinGecko first, then the exchanges that check it. */
export const rateSources = (env: Record<string, string | undefined> = process.env): Source[] => [coingeckoSource(env), ...EXCHANGE_SOURCES];

/** A ticker value as TL per USDC, or null if it isn't a sane number. */
export function parseQuote(v: unknown): number | null {
  const n = typeof v === 'number' ? v : typeof v === 'string' ? Number(v) : NaN;
  return Number.isFinite(n) && n > 1 && n < 10_000 ? n : null;
}

const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

export type Combined =
  | { ok: true; kurusPerUsdc: number; spreadBps: number; basis: 'coingecko' | 'exchange_median' }
  | { ok: false; reason: 'too_few_sources' | 'sources_disagree'; spreadBps: number | null };

const spreadOf = (xs: number[], mid: number) => Math.round(((Math.max(...xs) - Math.min(...xs)) / mid) * 10_000);

/**
 * The rate in kuruş per USDC.
 * - CoinGecko read: CoinGecko's price is the rate, if at least one exchange ticker was read and the
 *   exchanges' median is within 2% of it. A lone CoinGecko answer is never trusted on its own.
 * - No CoinGecko: the exchanges' median, which needs two of them within 2% of each other.
 */
export function combine(quotes: Record<string, number>): Combined {
  const cg = quotes[COINGECKO];
  const ex = Object.entries(quotes).filter(([k]) => k !== COINGECKO).map(([, v]) => v);
  const all = Object.values(quotes);
  if (cg != null) {
    if (ex.length === 0) return { ok: false, reason: 'too_few_sources', spreadBps: null };
    const exMid = median(ex);
    const spreadBps = spreadOf(all, cg);
    if (Math.abs(exMid - cg) / cg > MAX_SPREAD_BPS / 10_000) return { ok: false, reason: 'sources_disagree', spreadBps };
    return { ok: true, kurusPerUsdc: Math.round(cg * 100), spreadBps, basis: 'coingecko' };
  }
  if (ex.length < MIN_SOURCES) return { ok: false, reason: 'too_few_sources', spreadBps: null };
  const mid = median(ex);
  const spreadBps = spreadOf(ex, mid);
  if (spreadBps > MAX_SPREAD_BPS) return { ok: false, reason: 'sources_disagree', spreadBps };
  return { ok: true, kurusPerUsdc: Math.round(mid * 100), spreadBps, basis: 'exchange_median' };
}

export type PostDecision = { post: true; why: string } | { post: false; why: 'unchanged' | 'change_too_large' };

/**
 * Whether to send update_rate. `lastUpdateSecs` is the pool's rate_updated_ts (null if unknown).
 * A move larger than the program allows isn't sent: the program would reject it, and a jump that
 * big is more likely a bad source than the market; the admin can set it with update_pool.
 */
export function shouldPost(next: number, current: number, lastUpdateSecs: number | null, nowSecs: number, maxChangeBps = DEFAULT_MAX_CHANGE_BPS): PostDecision {
  const moveBps = current > 0 ? (Math.abs(next - current) / current) * 10_000 : Infinity;
  if (current > 0 && moveBps > maxChangeBps) return { post: false, why: 'change_too_large' };
  if (moveBps >= MIN_MOVE_BPS) return { post: true, why: `moved ${(moveBps / 100).toFixed(2)}%` };
  if (lastUpdateSecs == null || nowSecs - lastUpdateSecs >= REFRESH_SECS) return { post: true, why: 'refresh' };
  return { post: false, why: 'unchanged' };
}

type FetchJson = (url: string, headers?: Record<string, string>) => Promise<unknown>;

const fetchJson: FetchJson = async (url, headers = {}) => {
  const res = await fetch(url, { signal: AbortSignal.timeout(8000), headers: { accept: 'application/json', ...headers } });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
};

/** Reads every source; a failing source is just left out. */
export async function readQuotes(get: FetchJson = fetchJson, sources: Source[] = rateSources()): Promise<Record<string, number>> {
  const out: Record<string, number> = {};
  await Promise.all(
    sources.map(async (s) => {
      const q = parseQuote(s.price(await get(s.url, s.headers).catch(() => null)));
      if (q != null) out[s.name] = q;
    }),
  );
  return out;
}

export class RateKeeper {
  constructor(
    private db: SupabaseClient,
    private chain: Chain,
    private log: (msg: string) => void = console.log,
    private get: FetchJson = fetchJson,
  ) {}

  async tick(): Promise<void> {
    const quotes = await readQuotes(this.get);
    const c = combine(quotes);
    const row: Record<string, unknown> = { sources: quotes, spread_bps: c.spreadBps, kurus_per_usdc: c.ok ? c.kurusPerUsdc : null };

    if (!c.ok) {
      row.skipped_reason = c.reason;
      this.log(`! rate: ${c.reason} ${JSON.stringify(quotes)}`);
    } else {
      const [pool, nowSecs] = await Promise.all([this.chain.pool(), this.chain.chainTime()]);
      const current = Number(pool.kurusPerUsdc);
      const d = shouldPost(c.kurusPerUsdc, current, pool.rateUpdatedTs ?? null, nowSecs, pool.maxRateChangeBps ?? DEFAULT_MAX_CHANGE_BPS);
      if (!d.post) {
        row.skipped_reason = d.why;
        if (d.why === 'change_too_large') this.log(`! rate ${c.kurusPerUsdc} is too far from the pool's ${current}; not posting (admin can set it with update_pool)`);
      } else if (!this.chain.canUpdateRate()) {
        row.skipped_reason = 'program_has_no_update_rate';
        this.log(`… rate ${fmt(c.kurusPerUsdc)} TL/USDC (pool ${fmt(current)}); program has no update_rate yet, recorded only`);
      } else {
        row.tx_signature = await this.chain.updateRate(BigInt(c.kurusPerUsdc));
        row.posted = true;
        this.log(`⇄ rate ${fmt(current)} → ${fmt(c.kurusPerUsdc)} TL/USDC from ${c.basis} (${d.why}) ${row.tx_signature}`);
      }
    }
    const { error } = await this.db.from('fx_rates').insert(row);
    if (error) this.log(`! fx_rates row: ${error.message}`);
  }
}

const fmt = (kurus: number) => (kurus / 100).toFixed(2);
