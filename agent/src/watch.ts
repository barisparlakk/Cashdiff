// Watches products that have active policies and acts on price drops (docs/INTERFACES.md §4):
// re-reads their pages, submits attestations, closes stale ones, claims, and expires old policies.
// Runs inside the policy worker process. The decisions themselves are in drops.ts.
import type { SupabaseClient } from '@supabase/supabase-js';
import { PublicKey } from '@solana/web3.js';
import type { AttestationAccount, Chain, PolicyAccount, PoolState } from './chain.js';
import { bestPair, shouldAttest, staleAttestations, unneededAttestations, type Attestation, type Policy, type Read } from './drops.js';
import type { PriceRead } from './policy.js';
import type { Refund } from './push.js';
import type { Sink } from './sink.js';

/** How often a product with an active policy is re-read. The demo store is ours; real stores get polite spacing. */
// 20 s, matching the pool's 20 s attestation gap (lowered for Demo Day, Dec 2), so a demo payout
// lands about 25–50 s after the price drop.
const READ_EVERY_SECS: Record<string, number> = { demo: 20 };

/**
 * Seconds until the next watcher round: every 20 s normally. Each round lists every policy and
 * attestation account, which the public devnet RPC rate-limits, so after a failed round it backs
 * off exactly as before: 120 s, doubling, up to 10 minutes.
 */
export const WATCH_EVERY_SECS = 20;
const BACKOFF_SECS = 60;
export function watchDelaySecs(failures: number): number {
  if (failures <= 0) return WATCH_EVERY_SECS;
  return Math.min(600, BACKOFF_SECS * 2 ** failures);
}
const READ_EVERY_DEFAULT_SECS = 2 * 3600;

type Product = { id: string; url: string; store: string };

export class Watcher {
  private lastRead = new Map<string, number>(); // product hash -> ms
  private sellers = new Map<string, string | null>(); // policy pubkey -> seller at purchase
  private products = new Map<string, Product | null>(); // product hash -> row

  constructor(
    private db: SupabaseClient,
    private sink: Sink,
    private chain: Chain,
    private readPrice: (url: string) => Promise<PriceRead>,
    private log: (msg: string) => void = console.log,
    /** Push on payout (§15). Never throws; left out in tests and dry runs. */
    private push?: (r: Refund) => Promise<void>,
  ) {}

  async tick(): Promise<void> {
    const [pool, policies, atts, now] = await Promise.all([this.chain.pool(), this.chain.policies(), this.chain.attestations(), this.chain.chainTime()]);
    await this.syncStatuses(policies);

    // Expire policies past expiry + grace: releases their exposure in the pool.
    for (const p of policies.filter((p) => p.status === 'active' && now > p.expiryTs + pool.claimGraceSecs)) {
      await this.step(`expire ${short(p.pubkey)}`, async () => {
        const sig = await this.chain.expirePolicy(p.pubkey);
        p.status = 'expired';
        await this.setPolicyStatus(p.pubkey, 'expired');
        this.log(`⌛ policy ${short(p.pubkey)} expired ${sig}`);
      });
    }

    // A policy cancelled in the database (its demo order was returned, #127) is never paid, even
    // though it stays active on-chain until it expires.
    const cancelled = await this.cancelledKeys(policies.filter((p) => p.status === 'active'));
    const active = policies.filter((p) => p.status === 'active' && !cancelled.has(p.pubkey.toBase58()));
    const hashes = new Set([...active.map((p) => hex(p.productHash)), ...atts.map((a) => hex(a.productHash))]);
    for (const hash of hashes) {
      await this.step(`product ${hash.slice(0, 8)}`, () =>
        this.product(
          hash,
          pool,
          active.filter((p) => hex(p.productHash) === hash),
          atts.filter((a) => hex(a.productHash) === hash),
        ),
      );
    }
  }

  private async product(hash: string, pool: PoolState, onChain: PolicyAccount[], attAccounts: AttestationAccount[]): Promise<void> {
    const rate = Number(pool.kurusPerUsdc);
    const toPolicy = async (p: PolicyAccount): Promise<Policy> => ({
      pubkey: p.pubkey.toBase58(),
      purchasePrice: Number(p.purchasePrice),
      startTs: p.startTs,
      expiryTs: p.expiryTs,
      gapSecs: p.gapSecs,
      capUsdc: Number(p.capUsdc),
      seller: await this.sellerAt(p),
    });
    let policies = await Promise.all(onChain.map(toPolicy));
    let atts: Attestation[] = attAccounts.map((a) => ({
      pubkey: a.pubkey.toBase58(),
      price: Number(a.price),
      observedTs: a.observedTs,
      usable: a.agent.equals(pool.agent) && a.currency === pool.currency,
    }));
    const byKey = new Map(onChain.map((p) => [p.pubkey.toBase58(), p]));

    // 1. Claim whatever is claimable before anything gets closed.
    policies = await this.claimAll(policies, atts, byKey, pool, rate, hash);

    // 2. Re-read the page if it's due (only while some policy still needs this product).
    const product = await this.productRow(hash);
    let read: (Read & { observationId: number | null }) | null = null;
    const every = (product && READ_EVERY_SECS[product.store]) ?? READ_EVERY_DEFAULT_SECS;
    if (product && policies.length > 0 && Date.now() - (this.lastRead.get(hash) ?? 0) >= every * 1000) {
      this.lastRead.set(hash, Date.now());
      const r = await this.readPrice(product.url);
      if (r.ok && r.currency === 'TRY') {
        const observedTs = Math.min(Math.floor(Date.now() / 1000), await this.chain.chainTime());
        const observationId = await this.sink.observation(product.id, r, r.source);
        read = { price: r.price, observedTs, inStock: r.inStock, seller: r.seller, observationId };
      } else if (!r.ok) {
        this.log(`… ${hash.slice(0, 8)} read failed: ${r.detail}`);
      }
    }

    // 3. Close what a recovery made stale, and what no active policy can use.
    const stale = read ? staleAttestations(read, policies, atts) : [];
    const unneeded = unneededAttestations(policies, atts.filter((a) => !stale.includes(a)));
    for (const a of [...stale, ...unneeded]) {
      await this.step(`close ${a.pubkey.slice(0, 8)}`, async () => {
        const sig = await this.chain.closeAttestation(new PublicKey(a.pubkey));
        atts = atts.filter((x) => x !== a);
        await this.db.from('attestations').update({ closed_at: new Date().toISOString(), close_tx: sig }).eq('attestation_pubkey', a.pubkey);
        this.log(`✂ closed attestation ${a.pubkey.slice(0, 8)} at ${a.price} kuruş (${stale.includes(a) ? 'price recovered' : 'no longer needed'})`);
      });
    }

    // 4. Attest the new read if it starts or completes a pair.
    if (read && product) {
      const { attest, why } = shouldAttest(read, policies, atts);
      if (attest) {
        const sig = await this.chain.submitAttestation(hash, BigInt(read.price), read.observedTs);
        const pubkey = this.chain.attestationPda(hash, read.observedTs).toBase58();
        atts.push({ pubkey, price: read.price, observedTs: read.observedTs, usable: true });
        const { error } = await this.db.from('attestations').insert({
          product_id: product.id,
          observation_id: read.observationId,
          price: read.price,
          observed_at: iso(read.observedTs),
          attestation_pubkey: pubkey,
          tx_signature: sig,
        });
        if (error) this.log(`! attestation row: ${error.message}`);
        this.log(`✎ attested ${hash.slice(0, 8)} at ${read.price} kuruş (${why}) ${sig}`);
        // 5. The new attestation may complete a pair.
        await this.claimAll(policies, atts, byKey, pool, rate, hash);
      }
    }
  }

  /** Claims every policy that has a valid pair; returns the policies still active. */
  private async claimAll(policies: Policy[], atts: Attestation[], byKey: Map<string, PolicyAccount>, pool: PoolState, rate: number, hash: string): Promise<Policy[]> {
    const left: Policy[] = [];
    for (const p of policies) {
      const pair = bestPair(p, atts, rate);
      if (!pair) {
        left.push(p);
        continue;
      }
      const ok = await this.step(`claim ${p.pubkey.slice(0, 8)}`, async () => {
        const account = byKey.get(p.pubkey)!;
        const sig = await this.chain.claim(account, new PublicKey(pair.a.pubkey), new PublicKey(pair.b.pubkey), pool);
        await this.recordClaim(p, pair.a, pair.b, pair.payoutUsdc, sig, hash);
        this.log(`💸 claimed ${p.pubkey.slice(0, 8)}: ${pair.payoutUsdc / 1e6} USDC (paid on ${Math.max(pair.a.price, pair.b.price)} kuruş, bought at ${p.purchasePrice}) ${sig}`);
      });
      if (!ok) left.push(p);
    }
    return left;
  }

  private async recordClaim(p: Policy, a: Attestation, b: Attestation, amount: number, sig: string, hash: string) {
    const policyId = await this.setPolicyStatus(p.pubkey, 'paid');
    const product = await this.productRow(hash);
    if (!policyId || !product) return this.log(`! claim ${sig} paid, but the policy or product row is missing in Supabase`);
    // Attestation rows normally exist already; upsert covers ones made before a crash.
    const { data, error } = await this.db
      .from('attestations')
      .upsert(
        [a, b].map((x) => ({ product_id: product.id, price: x.price, observed_at: iso(x.observedTs), attestation_pubkey: x.pubkey })),
        { onConflict: 'attestation_pubkey' },
      )
      .select('id, attestation_pubkey');
    if (error) return this.log(`! claim ${sig}: attestation rows: ${error.message}`);
    const id = (k: string) => data.find((r) => r.attestation_pubkey === k)?.id;
    const { error: ce } = await this.db.from('claims').upsert(
      { policy_id: policyId, amount_usdc: amount, attestation_a: id(a.pubkey), attestation_b: id(b.pubkey), tx_signature: sig, status: 'confirmed' },
      { onConflict: 'policy_id' },
    );
    if (ce) return this.log(`! claim ${sig}: claims row: ${ce.message}`);
    await this.push?.({ policyId, purchasePrice: p.purchasePrice, paidOnPrice: Math.max(a.price, b.price), amountUsdc: amount });
  }

  /** Mirrors on-chain status changes we didn't make ourselves (or missed after a crash). */
  /** On-chain active policies that are cancelled in the database. */
  private async cancelledKeys(active: PolicyAccount[]): Promise<Set<string>> {
    if (active.length === 0) return new Set();
    const { data, error } = await this.db
      .from('policies')
      .select('policy_pubkey')
      .eq('status', 'cancelled')
      .in('policy_pubkey', active.map((p) => p.pubkey.toBase58()));
    // Fail closed: if we can't tell which are cancelled, pay nothing this round.
    if (error) throw new Error(`cancelled policies: ${error.message}`);
    return new Set((data ?? []).map((r) => r.policy_pubkey as string));
  }

  private async syncStatuses(policies: PolicyAccount[]) {
    const done = policies.filter((p) => p.status !== 'active');
    if (done.length === 0) return;
    const { data } = await this.db.from('policies').select('policy_pubkey, status').in('policy_pubkey', done.map((p) => p.pubkey.toBase58())).eq('status', 'active');
    for (const row of data ?? []) {
      const p = done.find((x) => x.pubkey.toBase58() === row.policy_pubkey)!;
      await this.setPolicyStatus(p.pubkey, p.status);
      this.log(`↻ policy ${short(p.pubkey)} is ${p.status} on-chain; Supabase updated`);
    }
  }

  private async setPolicyStatus(pubkey: PublicKey | string, status: 'paid' | 'expired' | 'active'): Promise<string | null> {
    const { data, error } = await this.db.from('policies').update({ status }).eq('policy_pubkey', pubkey.toString()).select('id').maybeSingle();
    if (error) this.log(`! policy status: ${error.message}`);
    return (data?.id as string) ?? null;
  }

  private async productRow(hash: string): Promise<Product | null> {
    if (!this.products.has(hash)) {
      const { data } = await this.db.from('products').select('id, url, store').eq('product_hash', hash).maybeSingle();
      this.products.set(hash, (data as Product) ?? null);
    }
    return this.products.get(hash)!;
  }

  /** The seller named on the page when the policy was created (latest observation up to its start). */
  private async sellerAt(p: PolicyAccount): Promise<string | null> {
    const key = p.pubkey.toBase58();
    if (!this.sellers.has(key)) {
      const product = await this.productRow(hex(p.productHash));
      let seller: string | null = null;
      if (product) {
        const { data } = await this.db
          .from('price_observations')
          .select('seller')
          .eq('product_id', product.id)
          .neq('source', 'llm')
          .lte('observed_at', iso(p.startTs + 60))
          .order('observed_at', { ascending: false })
          .limit(1)
          .maybeSingle();
        seller = (data?.seller as string) ?? null;
      }
      this.sellers.set(key, seller);
    }
    return this.sellers.get(key)!;
  }

  /** Runs one action; logs and swallows its error so one product can't stop the others. */
  private async step(what: string, fn: () => Promise<void>): Promise<boolean> {
    try {
      await fn();
      return true;
    } catch (e) {
      this.log(`! ${what}: ${(e as Error).message.slice(0, 200)}`);
      return false;
    }
  }
}

const hex = (b: Buffer) => b.toString('hex');
const short = (k: PublicKey) => k.toBase58().slice(0, 8);
const iso = (unixSecs: number) => new Date(unixSecs * 1000).toISOString();
