// Policy worker (docs/INTERFACES.md §4–5). Runs on the agent's Mac:
//  - every 15 s it picks up pending policy_requests, checks the store page, creates the policy on
//    devnet, and records the result;
//  - every 10 min it reads the TRY→USDC rate from public tickers and posts it to the pool when it
//    moved or is getting old (rate.ts, INTERFACES §11);
//  - every 60 s it pays confirmed affiliate commissions into the pool (contribute.ts, INTERFACES §12),
//    and, with PURCHASE_CHECK=1, cancels policies whose demo order was returned (#127);
//  - with JURY_MODE=1, it lowers a demo-store price a minute after a demo policy goes active and
//    puts it back after the payout (jury.ts), so a judge sees a whole payout on their own;
//  - every 20 s it runs the drop watcher (watch.ts): re-reads products with active policies when
//    due, attests drops, closes stale attestations, claims payouts and expires old policies. When
//    the Solana RPC fails it backs off (up to 10 min), so an outage or rate limit isn't made worse.
// Usage: npm run policy-worker            (keeps running; the LaunchAgent restarts it)
//        npm run policy-worker -- --once  (process what's pending now, then exit)
import { createClient } from '@supabase/supabase-js';
import { Chain } from './chain.js';
import { delayFor, sleep } from './http.js';
import { fetchPage, firecrawlFromEnv } from './firecrawl.js';
import { extractJsonLd } from './jsonld.js';
import { extractWithSelector } from './selectors.js';
import { storeForUrl } from './stores.js';
import { SupabaseSink } from './sink.js';
import { decide, returnedPolicies, type Outcome, type PolicyRequest, type PriceRead, type SaleStatus } from './policy.js';
import { Watcher, watchDelaySecs } from './watch.js';
import { sendRefundPush } from './push.js';
import { RATE_EVERY_SECS, RateKeeper } from './rate.js';
import { CONTRIBUTE_EVERY_SECS, Contributor } from './contribute.js';
import { JuryMode } from './jury.js';

const POLL_SECS = 15;
const MAX_ATTEMPTS = 5; // transient failures (store unreachable, RPC trouble) before we reject
const MAX_RUNTIME_SECS = 3600; // exit hourly so the LaunchAgent restarts us on fresh code

const { SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY } = process.env;
if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
  console.error('Needs SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY (run with --env-file=.env).');
  process.exit(1);
}
const db = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
const sink = new SupabaseSink(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
const chain = Chain.fromEnv();
const attempts = new Map<string, number>();
// The purchase check (#127): demo-store requests need a matching affiliate sale. Off unless set, so
// it can be switched on after the migration and the demo store are deployed, and off again.
const PURCHASE_CHECK = process.env.PURCHASE_CHECK === '1';

// Stores get the same polite spacing as in the collector, also across poll rounds.
const lastFetch = new Map<string, number>();
const firecrawl = firecrawlFromEnv();

async function readPrice(url: string): Promise<PriceRead> {
  const origin = new URL(url).origin;
  const wait = (lastFetch.get(origin) ?? 0) + (await delayFor(origin)) * 1000 - Date.now();
  if (wait > 0) await sleep(wait / 1000);
  lastFetch.set(origin, Date.now());

  const store = storeForUrl(url);
  const hasPrice = (html: string) => !!(extractJsonLd(html) ?? (store ? extractWithSelector(store, html) : null));
  const res = await fetchPage(url, hasPrice, firecrawl);
  if (res.via === 'firecrawl') console.log(`firecrawl: read ${url} (${firecrawl?.usedToday} calls today)`);
  if (!res.ok) {
    if (res.status === 404 || res.status === 410) return { ok: false, kind: 'gone', detail: res.error };
    return { ok: false, kind: 'unreachable', detail: res.error };
  }
  const jsonld = extractJsonLd(res.html);
  const price = jsonld ?? (store ? extractWithSelector(store, res.html) : null);
  if (!price) return { ok: false, kind: 'no_price', detail: 'no price in JSON-LD or store selector' };
  return { ok: true, ...price, source: jsonld ? 'jsonld' : 'embedded' };
}

/** The affiliate network's latest status for an order (append-only log), or null if it never saw it. */
async function sale(orderRefHash: string): Promise<SaleStatus> {
  const { data, error } = await db
    .from('affiliate_events')
    .select('status')
    .eq('order_ref_hash', orderRefHash)
    .order('created_at', { ascending: false })
    .limit(1);
  if (error) throw new Error(`affiliate_events: ${error.message}`); // decide() turns this into a retry
  return (data?.[0]?.status as SaleStatus | undefined) ?? null;
}

/**
 * Cancels active demo policies whose order the store reported as returned. The drop watcher skips
 * cancelled policies, so they are never paid. The on-chain policy stays active: `claim` also accepts
 * the policy's own user as signer, so a program change is the real fix (after the hackathon).
 */
async function cancelReturned(): Promise<void> {
  const { data: active, error } = await db.from('policies').select('id, order_ref_hash').eq('status', 'active').eq('store', 'demo');
  if (error) throw new Error(`active demo policies: ${error.message}`);
  if (!active?.length) return;
  const { data: events, error: ee } = await db
    .from('affiliate_events')
    .select('order_ref_hash, status, created_at')
    .in('order_ref_hash', active.map((p) => p.order_ref_hash));
  if (ee) throw new Error(`affiliate_events: ${ee.message}`);
  const returned = returnedPolicies(active, events ?? []);
  if (!returned.length) return;
  const { data: done, error: ue } = await db
    .from('policies')
    .update({ status: 'cancelled' })
    .in('id', returned.map((p) => p.id))
    .eq('status', 'active')
    .select('id');
  if (ue) throw new Error(`cancel: ${ue.message}`);
  for (const p of done ?? []) console.log(`↩ policy ${String(p.id).slice(0, 8)} cancelled: the order was returned`);
}

const now = () => new Date().toISOString();
const iso = (unixSecs: number) => new Date(unixSecs * 1000).toISOString();

async function record(req: PolicyRequest, out: Outcome): Promise<void> {
  // Keep the page read as a normal price observation (useful data either way).
  if (out.read?.ok) {
    const ids = await sink.upsertProducts([{ url: req.product_url, product_hash: req.product_hash, store: req.store }]);
    await sink.observation(ids.get(req.product_url)!, out.read, out.read.source);
  }

  if (out.kind === 'retry') return;

  if (out.kind === 'rejected') {
    const { error } = await db
      .from('policy_requests')
      .update({ status: 'rejected', reason: out.reason, observed_price: out.observedPrice ?? null, updated_at: now() })
      .eq('id', req.id)
      .eq('status', 'pending');
    if (error) throw new Error(`update request: ${error.message}`);
    return;
  }

  const ids = await sink.upsertProducts([{ url: req.product_url, product_hash: req.product_hash, store: req.store }]);
  const { data: policy, error: pe } = await db
    .from('policies')
    .upsert(
      {
        user_id: req.user_id,
        product_id: ids.get(req.product_url)!,
        store: req.store,
        order_ref_hash: req.order_ref_hash,
        purchase_price: out.observedPrice,
        currency: 'TRY',
        purchased_at: req.purchased_at,
        starts_at: iso(out.policy.startTs),
        expires_at: iso(out.policy.expiryTs),
        cap_usdc: Number(out.policy.capUsdc),
        status: 'active',
        policy_pubkey: out.policyPubkey,
        create_tx: out.txSignature,
      },
      { onConflict: 'order_ref_hash' },
    )
    .select('id')
    .single();
  if (pe) throw new Error(`upsert policy: ${pe.message}`);

  const { error } = await db
    .from('policy_requests')
    .update({
      status: 'accepted',
      observed_price: out.observedPrice,
      policy_id: policy.id,
      policy_pubkey: out.policyPubkey,
      tx_signature: out.txSignature,
      updated_at: now(),
    })
    .eq('id', req.id)
    .eq('status', 'pending');
  if (error) throw new Error(`update request: ${error.message}`);
}

/** Returns true when the request became an on-chain policy. */
async function processOne(req: PolicyRequest): Promise<boolean> {
  let out: Outcome;
  try {
    out = await decide(req, { readPrice, chain, ...(PURCHASE_CHECK ? { sale } : {}) });
  } catch (e) {
    // Supabase or RPC trouble before anything was sent: try again next round.
    out = { kind: 'retry', reason: 'internal_error', detail: (e as Error).message.slice(0, 200) };
  }

  if (out.kind === 'retry') {
    const n = (attempts.get(req.id) ?? 0) + 1;
    attempts.set(req.id, n);
    if (n >= MAX_ATTEMPTS) {
      out = { kind: 'rejected', reason: out.reason, detail: `${out.detail} (after ${n} attempts)`, read: out.read };
    } else {
      console.log(`… ${req.id.slice(0, 8)} retry ${n}/${MAX_ATTEMPTS}: ${out.detail}`);
    }
  }

  await record(req, out);
  if (out.kind === 'accepted') {
    attempts.delete(req.id);
    console.log(`✓ ${req.id.slice(0, 8)} ${req.store} accepted at ${out.observedPrice} kuruş → ${out.policyPubkey}${out.recovered ? ' (recovered)' : ''} ${out.txSignature ?? ''}`);
    return true;
  } else if (out.kind === 'rejected') {
    attempts.delete(req.id);
    console.log(`✗ ${req.id.slice(0, 8)} ${req.store} rejected: ${out.reason} (${out.detail})`);
  }
  return false;
}

async function pending(): Promise<PolicyRequest[]> {
  const { data, error } = await db
    .from('policy_requests')
    .select('id, user_id, store, product_url, product_hash, order_ref_hash, claimed_price, currency, purchased_at, wallet_address')
    .eq('status', 'pending')
    .order('created_at')
    .limit(20);
  if (error) throw new Error(`list pending: ${error.message}`);
  return data as PolicyRequest[];
}

async function main() {
  const once = process.argv.includes('--once');
  const started = Date.now();
  const watcher = new Watcher(db, sink, chain, readPrice, console.log, (r) =>
    sendRefundPush(r, { db, accessToken: process.env.EXPO_ACCESS_TOKEN || undefined }),
  );
  let nextWatch = 0;
  let watchFailures = 0;
  const rates = new RateKeeper(db, chain);
  let nextRate = 0;
  const contributor = new Contributor(db, chain);
  let nextContribute = 0;
  const jury = JuryMode.fromEnv(db);
  // The balance is informational: an RPC outage at startup mustn't stop the worker (launchd would
  // restart it every 30 s and hammer the RPC; on Nov 20 that's what kept it rate-limited).
  const balance = await chain.balanceSol().then((b) => `${b.toFixed(3)} SOL`).catch((e) => `balance unknown (${(e as Error).message.slice(0, 80)})`);
  console.log(`policy worker: agent ${chain.agentKey.toBase58()}, ${balance}${once ? ', once' : `, polling every ${POLL_SECS}s`}; Firecrawl fallback: ${firecrawl ? `on (max ${firecrawl.cfg.maxPerDay}/day)` : 'off'}; purchase check: ${PURCHASE_CHECK ? 'on' : 'off'}; jury mode: ${jury ? `on (${jury.settings})` : 'off'}`);

  for (;;) {
    try {
      for (const req of await pending()) {
        try {
          if (await processOne(req)) {
            // A policy just went on-chain, so the RPC works: watch it now instead of waiting out
            // a backoff left by an earlier outage (on Dec 1 a new demo policy waited ~8 min).
            watchFailures = 0;
            nextWatch = 0;
          }
        } catch (e) {
          console.error(`! ${req.id.slice(0, 8)} ${(e as Error).message}`); // never crash the loop
        }
      }
    } catch (e) {
      console.error(`! poll: ${(e as Error).message}`);
    }
    if (once || Date.now() >= nextRate) {
      // Before the watcher, so claims use a fresh rate. A failed rate round never blocks them.
      await rates.tick().catch((e) => console.error(`! rate: ${(e as Error).message.slice(0, 160)}`));
      nextRate = Date.now() + RATE_EVERY_SECS * 1000;
    }
    if (once || Date.now() >= nextContribute) {
      // After the rate keeper, so commissions convert at a fresh rate. Never blocks the watcher.
      await contributor.tick().catch((e) => console.error(`! contribute: ${(e as Error).message.slice(0, 160)}`));
      if (PURCHASE_CHECK) await cancelReturned().catch((e) => console.error(`! returns: ${(e as Error).message.slice(0, 160)}`));
      nextContribute = Date.now() + CONTRIBUTE_EVERY_SECS * 1000;
    }
    // Before the watcher, so a fresh drop is read in the same round. Never blocks it.
    if (jury) await jury.tick().catch((e) => console.error(`! jury: ${(e as Error).message.slice(0, 160)}`));
    if (once || Date.now() >= nextWatch) {
      try {
        await watcher.tick();
        if (watchFailures > 0) console.log(`watch: Solana RPC reachable again after ${watchFailures} failed rounds`);
        watchFailures = 0;
      } catch (e) {
        watchFailures++;
        // "fetch failed" alone doesn't say why the RPC was unreachable (timeout, reset, DNS), so add the cause.
        const cause = (e as { cause?: { code?: string; message?: string } }).cause;
        const why = cause ? ` [${cause.code ?? cause.message?.slice(0, 80)}]` : '';
        console.error(`! watch: ${(e as Error).message.slice(0, 160)}${why} (next try in ${watchDelaySecs(watchFailures)} s)`);
      }
      nextWatch = Date.now() + watchDelaySecs(watchFailures) * 1000;
    }
    if (once || Date.now() - started > MAX_RUNTIME_SECS * 1000) return;
    // Wake for whichever is due first: the next poll or the next watcher round. A flat 15 s sleep
    // turned the watcher's 20 s into ~40 s between demo reads (Dec 2), and a payout needs two reads.
    await sleep(Math.max(1, Math.min(POLL_SECS, (nextWatch - Date.now()) / 1000)));
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
