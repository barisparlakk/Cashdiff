// Policy worker decisions (docs/INTERFACES.md §5): given one pending policy request, check the
// store page and either create the on-chain policy or reject the request with a reason.
// Everything with side effects (fetching, the chain) is passed in, so this file is easy to test.
import type { PublicKey } from '@solana/web3.js';
import type { PolicyState, PoolState } from './chain.js';
import { exposureAllows, parsePubkey, programErrorName } from './chain.js';
import { normalizeUrl, productHash } from './normalize.js';
import { storeForUrl } from './stores.js';
import type { PriceSource } from './sink.js';

export type PolicyRequest = {
  id: string;
  user_id: string;
  store: string;
  product_url: string;
  product_hash: string;
  order_ref_hash: string;
  claimed_price: number; // kuruş
  currency: string;
  purchased_at: string;
  wallet_address: string;
};

export type RejectReason = 'price_mismatch' | 'exposure_limit' | 'fetch_failed' | 'not_a_product_page' | 'already_protected' | 'purchase_unverified' | 'internal_error';

/** The affiliate network's latest word on an order (`affiliate_events.status`), or null when it never saw it. */
export type SaleStatus = 'sale_pending' | 'confirmed' | 'reversed' | null;

/** A deterministic price read of the product page. The LLM is never used here (§4). */
export type PriceRead =
  | { ok: true; price: number; currency: string; source: Exclude<PriceSource, 'llm'>; title: string | null; inStock: boolean | null; seller: string | null }
  | { ok: false; kind: 'gone' | 'unreachable' | 'no_price'; detail: string };

export type Outcome =
  | { kind: 'accepted'; observedPrice: number; policyPubkey: string; txSignature: string | null; policy: PolicyState; recovered: boolean; read?: PriceRead }
  | { kind: 'rejected'; reason: RejectReason; observedPrice?: number; detail: string; read?: PriceRead }
  | { kind: 'retry'; reason: RejectReason; detail: string; read?: PriceRead }; // transient: stays pending

export type Deps = {
  readPrice(url: string): Promise<PriceRead>;
  /**
   * The purchase check (#127): the affiliate network's latest status for this order. Only set when
   * the check is on (PURCHASE_CHECK=1), and only asked for stores that report sales (the demo store).
   */
  sale?(orderRefHashHex: string): Promise<SaleStatus>;
  chain: {
    agentKey: PublicKey;
    policyPda(orderRefHashHex: string): PublicKey;
    policy(orderRefHashHex: string): Promise<PolicyState | null>;
    pool(): Promise<PoolState>;
    createPolicy(a: { user: PublicKey; productHashHex: string; orderRefHashHex: string; purchasePrice: bigint }): Promise<string>;
    firstSignature(address: PublicKey): Promise<string | null>;
  };
};

export const PRICE_TOLERANCE_PCT = 2;

/** Stores whose sales reach us through the (mock) affiliate network, so a purchase can be checked. */
export const SALE_REPORTING_STORES = new Set(['demo']);

/** |observed − claimed| ≤ 2% of the claimed price, in integer math. */
export function priceMatches(claimed: number, observed: number): boolean {
  return Math.abs(observed - claimed) * 100 <= claimed * PRICE_TOLERANCE_PCT;
}

const reject = (reason: RejectReason, detail: string, extra: Partial<Extract<Outcome, { kind: 'rejected' }>> = {}): Outcome => ({ kind: 'rejected', reason, detail, ...extra });

export async function decide(req: PolicyRequest, deps: Deps): Promise<Outcome> {
  const { chain } = deps;

  // 1. Sanity checks on what the Edge Function stored. These should never fail.
  const user = parsePubkey(req.wallet_address);
  if (!user) return reject('internal_error', 'wallet_address is not a valid public key');
  const url = normalizeUrl(req.product_url);
  if (productHash(url) !== req.product_hash) return reject('internal_error', 'product_hash does not match product_url');
  if (storeForUrl(url) !== req.store) return reject('internal_error', `store ${req.store} does not match the URL`);
  if (req.currency !== 'TRY') return reject('internal_error', `unsupported currency ${req.currency}`);

  // 2. A policy for this order already on-chain: ours from an earlier run that crashed before
  //    updating Supabase (finish it), or a different one (reject).
  const existing = await chain.policy(req.order_ref_hash);
  if (existing) {
    if (existing.user.equals(user) && existing.productHash.toString('hex') === req.product_hash) {
      const pda = chain.policyPda(req.order_ref_hash);
      return {
        kind: 'accepted',
        observedPrice: Number(existing.purchasePrice),
        policyPubkey: pda.toBase58(),
        txSignature: await chain.firstSignature(pda),
        policy: existing,
        recovered: true,
      };
    }
    return reject('already_protected', 'a policy for this order already exists');
  }

  // 3. The purchase check (#127): on a store that reports sales, only a purchase the affiliate
  //    network saw and that wasn't returned can be protected. Vatan and MediaMarkt stay self-declared.
  if (deps.sale && SALE_REPORTING_STORES.has(req.store)) {
    const sale = await deps.sale(req.order_ref_hash);
    if (sale === 'reversed') return reject('purchase_unverified', 'the store reports this order as returned');
    if (sale !== 'sale_pending' && sale !== 'confirmed') return reject('purchase_unverified', 'no sale for this order from the affiliate network');
  }

  // 4. Read the store's price now. Only deterministic reads count (JSON-LD, store selector).
  const read = await deps.readPrice(url);
  if (!read.ok) {
    if (read.kind === 'gone') return reject('not_a_product_page', read.detail, { read });
    if (read.kind === 'unreachable') return { kind: 'retry', reason: 'fetch_failed', detail: read.detail, read };
    return reject('fetch_failed', read.detail, { read });
  }
  if (read.currency !== 'TRY') return reject('price_mismatch', `page currency ${read.currency}`, { observedPrice: read.price, read });
  if (!priceMatches(req.claimed_price, read.price)) {
    return reject('price_mismatch', `claimed ${req.claimed_price}, page shows ${read.price}`, { observedPrice: read.price, read });
  }

  // 5. Exposure limit, checked before sending so we don't pay fees for a certain failure.
  const pool = await chain.pool();
  if (!pool.agent.equals(chain.agentKey)) return { kind: 'retry', reason: 'internal_error', detail: 'pool.agent is not this agent key', read };
  if (!exposureAllows(pool)) return reject('exposure_limit', 'pool exposure limit reached', { observedPrice: read.price, read });

  // 6. Create the policy with the price we observed, not the user's number.
  try {
    const txSignature = await chain.createPolicy({ user, productHashHex: req.product_hash, orderRefHashHex: req.order_ref_hash, purchasePrice: BigInt(read.price) });
    const policy = await chain.policy(req.order_ref_hash);
    if (!policy) return { kind: 'retry', reason: 'internal_error', detail: `sent ${txSignature} but the policy account is not visible yet`, read };
    return { kind: 'accepted', observedPrice: read.price, policyPubkey: chain.policyPda(req.order_ref_hash).toBase58(), txSignature, policy, recovered: false, read };
  } catch (e) {
    const name = programErrorName(e);
    if (name === 'ExposureLimit') return reject('exposure_limit', 'pool exposure limit reached', { observedPrice: read.price, read });
    if (name) return reject('internal_error', `create_policy failed: ${name}`, { observedPrice: read.price, read });
    // No program error: network trouble, a timeout (the tx may still land), or "already in use".
    // Retrying is safe: step 2 picks up a policy that did get created.
    return { kind: 'retry', reason: 'internal_error', detail: `create_policy: ${(e as Error).message.slice(0, 200)}`, read };
  }
}

/**
 * Active policies whose order the store has since reported as returned (latest event `reversed`).
 * The agent marks them cancelled, and the drop watcher no longer pays them (#127). Events are an
 * append-only log, so the latest one per order decides.
 */
export function returnedPolicies<P extends { order_ref_hash: string }>(
  active: P[],
  events: { order_ref_hash: string; status: string; created_at: string }[],
): P[] {
  const latest = new Map<string, { status: string; created_at: string }>();
  for (const e of events) {
    const seen = latest.get(e.order_ref_hash);
    if (!seen || e.created_at >= seen.created_at) latest.set(e.order_ref_hash, e);
  }
  return active.filter((p) => latest.get(p.order_ref_hash)?.status === 'reversed');
}
