// GET /functions/v1/market?days=N (docs/INTERFACES.md §15). CoinGecko's USDC price in lira, now and
// per UTC day, in kuruş per USDC (§1). The Seeker app calls this, so the CoinGecko key stays in the
// function's secrets and never ships in the APK.
//
// Keys, in order: COINGECKO_API_KEY (paid, pro-api), COINGECKO_DEMO_API_KEY (free demo key), neither
// (keyless public API). The function always fetches the full 365 days and slices it for each `days`
// value, so one cached answer (5 minutes) serves every request: cycling `days` can't burn the quota.
// If CoinGecko fails, the last answer is served even when it's older than that.
//
// Uses only web-standard APIs, so it runs on the Edge runtime (Deno) and in Node tests.

export type Keys = { pro?: string; demo?: string };
type Cached = { storedAt: number; body: MarketBody };
export type Cache = { full?: Cached };
export type Deps = {
  keys: Keys;
  fetch: typeof fetch;
  now?: () => number;
  cache?: Cache;
};

export type MarketBody = {
  kurus_per_usdc: number;
  at: string;
  history: { day: string; kurus_per_usdc: number }[];
  attribution: { text: string; url: string };
};

export const CACHE_MS = 5 * 60 * 1000;
export const DEFAULT_DAYS = 30;
export const MAX_DAYS = 365;
const TIMEOUT_MS = 8_000;
const ATTRIBUTION = { text: 'Data provided by CoinGecko', url: 'https://www.coingecko.com/en/coins/usd-coin' };

export const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
};

const json = (status: number, body: unknown, cache = 'no-store') =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json', 'Cache-Control': cache } });
const fail = (status: number, error: string, message: string) => json(status, { error, message });

const sharedCache: Cache = {};
const DAY_MS = 86_400_000;

export function coingeckoApi(keys: Keys): { base: string; headers: Record<string, string> } {
  if (keys.pro) return { base: 'https://pro-api.coingecko.com/api/v3', headers: { 'x-cg-pro-api-key': keys.pro } };
  if (keys.demo) return { base: 'https://api.coingecko.com/api/v3', headers: { 'x-cg-demo-api-key': keys.demo } };
  return { base: 'https://api.coingecko.com/api/v3', headers: {} };
}

/** TL per USDC → kuruş per USDC, or null if it isn't a sane number (1–10,000 TL). */
export function toKurus(v: unknown): number | null {
  const n = typeof v === 'number' ? v : typeof v === 'string' ? Number(v) : NaN;
  if (!Number.isFinite(n) || n < 1 || n > 10_000) return null;
  return Math.round(n * 100);
}

/** CoinGecko's [ms, price] points → one value per UTC day (the day's last point), oldest first. */
export function dailyKurus(points: unknown): { day: string; kurus_per_usdc: number }[] {
  if (!Array.isArray(points)) return [];
  const byDay = new Map<string, { ms: number; kurus: number }>();
  for (const p of points) {
    if (!Array.isArray(p) || typeof p[0] !== 'number' || !Number.isFinite(p[0])) continue;
    const kurus = toKurus(p[1]);
    if (kurus == null) continue;
    const day = new Date(p[0]).toISOString().slice(0, 10);
    const prev = byDay.get(day);
    if (!prev || p[0] >= prev.ms) byDay.set(day, { ms: p[0], kurus });
  }
  return [...byDay.entries()].sort(([a], [b]) => (a < b ? -1 : 1)).map(([day, v]) => ({ day, kurus_per_usdc: v.kurus }));
}

async function load(deps: Deps): Promise<MarketBody> {
  const api = coingeckoApi(deps.keys);
  const get = async (path: string) => {
    const res = await deps.fetch(`${api.base}${path}`, {
      headers: { accept: 'application/json', ...api.headers },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!res.ok) throw new Error(`CoinGecko ${res.status} ${path.replace(/\?.*/, '')}`);
    return res.json();
  };
  const [price, chart] = await Promise.all([
    get('/simple/price?ids=usd-coin&vs_currencies=try&include_last_updated_at=true'),
    get(`/coins/usd-coin/market_chart?vs_currency=try&days=${MAX_DAYS}&interval=daily`),
  ]);
  const now = toKurus(price?.['usd-coin']?.try);
  if (now == null) throw new Error('CoinGecko: no usd-coin/try price');
  const updated = Number(price?.['usd-coin']?.last_updated_at);
  const at = new Date(Number.isFinite(updated) && updated > 0 ? updated * 1000 : (deps.now ?? Date.now)()).toISOString();

  // Today's entry is the current price, so the chart ends where the headline number is.
  const history = dailyKurus(chart?.prices);
  const today = at.slice(0, 10);
  const last = history[history.length - 1];
  if (last?.day === today) last.kurus_per_usdc = now;
  else history.push({ day: today, kurus_per_usdc: now });

  return { kurus_per_usdc: now, at, history, attribution: ATTRIBUTION };
}

/** The answer with only the last `days` UTC days of history, ending on the answer's own day. */
export function lastDays(body: MarketBody, days: number): MarketBody {
  const end = Date.parse(body.at.slice(0, 10));
  const from = new Date(end - (days - 1) * DAY_MS).toISOString().slice(0, 10);
  return { ...body, history: body.history.filter((h) => h.day >= from) };
}

export async function handle(req: Request, deps: Deps): Promise<Response> {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
  if (req.method !== 'GET') return fail(405, 'method_not_allowed', 'Use GET.');

  const raw = new URL(req.url).searchParams.get('days');
  const days = raw == null || raw === '' ? DEFAULT_DAYS : Number(raw);
  if (!Number.isInteger(days) || days < 1 || days > MAX_DAYS) {
    return fail(400, 'bad_input', `days must be a whole number from 1 to ${MAX_DAYS}.`);
  }

  const cache = deps.cache ?? sharedCache;
  const now = (deps.now ?? Date.now)();
  const hit = cache.full;
  if (hit && now - hit.storedAt < CACHE_MS) return json(200, lastDays(hit.body, days), 'public, max-age=300');

  try {
    const body = await load(deps);
    cache.full = { storedAt: now, body };
    return json(200, lastDays(body, days), 'public, max-age=300');
  } catch (e) {
    console.warn('market:', e instanceof Error ? e.message : e);
    if (hit) return json(200, lastDays(hit.body, days), 'public, max-age=60');
    return fail(502, 'upstream_failed', 'Market data is unavailable right now. Try again in a minute.');
  }
}
