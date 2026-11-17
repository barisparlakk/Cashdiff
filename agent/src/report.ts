// Per-store collector report from Supabase: success rate, how prices were read, top failure reasons.
// Usage: npm run report            (last 7 days)
//        npm run report -- --days 3
import { createClient } from '@supabase/supabase-js';

const daysArg = process.argv.indexOf('--days');
const days = daysArg >= 0 ? Number(process.argv[daysArg + 1]) : 7;
const since = new Date(Date.now() - days * 86_400_000).toISOString();

const { SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY } = process.env;
if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
  console.error('Needs SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY (run with --env-file=.env).');
  process.exit(1);
}
const db = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });

async function all<T>(table: string, select: string): Promise<T[]> {
  const rows: T[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await db.from(table).select(select).gte('observed_at', since).range(from, from + 999);
    if (error) throw new Error(`${table}: ${error.message}`);
    rows.push(...(data as T[]));
    if (!data || data.length < 1000) return rows;
  }
}

type Obs = { source: string; products: { store: string } | null };
type Fail = { stage: string; error: string | null; products: { store: string } | null };

const [obs, fails, runsRes] = await Promise.all([
  all<Obs>('price_observations', 'source, products(store)'),
  all<Fail>('fetch_failures', 'stage, error, products(store)'),
  db.from('collector_runs').select('started_at, ok, failed').gte('started_at', since).order('started_at'),
]);
if (runsRes.error) throw new Error(runsRes.error.message);
const runs = runsRes.data ?? [];

type Row = { ok: number; failed: number; bySource: Record<string, number>; reasons: Record<string, number> };
const stores: Record<string, Row> = {};
const row = (s: string) => (stores[s] ??= { ok: 0, failed: 0, bySource: {}, reasons: {} });
for (const o of obs) {
  const r = row(o.products?.store ?? '?');
  r.ok++;
  r.bySource[o.source] = (r.bySource[o.source] ?? 0) + 1;
}
for (const f of fails) {
  const r = row(f.products?.store ?? '?');
  r.failed++;
  // Group "HTTP 403", "no Product price in JSON-LD; llm: …" and so on without per-URL noise.
  const reason = `${f.stage}: ${(f.error ?? '').replace(/https?:\/\/\S+/g, '').trim().slice(0, 70)}`;
  r.reasons[reason] = (r.reasons[reason] ?? 0) + 1;
}

console.log(`Collector report, last ${days} day(s) (since ${since.slice(0, 16).replace('T', ' ')} UTC)`);
console.log(`Runs: ${runs.length}${runs.length ? `, first ${runs[0].started_at.slice(0, 16)}, last ${runs[runs.length - 1].started_at.slice(0, 16)}` : ''}\n`);
console.log('store         reads   ok  failed  success  how read');
for (const [store, r] of Object.entries(stores).sort()) {
  const total = r.ok + r.failed;
  const how = Object.entries(r.bySource).map(([s, n]) => `${s} ${n}`).join(', ');
  console.log(`${store.padEnd(12)} ${String(total).padStart(6)} ${String(r.ok).padStart(4)} ${String(r.failed).padStart(7)}  ${String(Math.round((100 * r.ok) / total)).padStart(6)}%  ${how}`);
}
console.log('\nTop failure reasons');
for (const [store, r] of Object.entries(stores).sort()) {
  const top = Object.entries(r.reasons).sort((a, b) => b[1] - a[1]).slice(0, 3);
  for (const [reason, n] of top) console.log(`  ${store.padEnd(11)} ${String(n).padStart(4)}×  ${reason}`);
}
