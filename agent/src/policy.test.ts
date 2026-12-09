import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Keypair, PublicKey } from '@solana/web3.js';
import { decide, priceMatches, returnedPolicies, type Deps, type PolicyRequest, type PriceRead, type SaleStatus } from './policy.js';
import type { PolicyState, PoolState } from './chain.js';
import { normalizeUrl, productHash } from './normalize.js';

const agentKey = Keypair.generate().publicKey;
const wallet = Keypair.generate().publicKey;
const url = normalizeUrl('https://www.vatanbilgisayar.com/tcl-75c6k-75inc-189-cm-4k-uhd-google-miniled-tv-uydu-alicili.html');
const orderHash = 'ab'.repeat(32);

const request = (over: Partial<PolicyRequest> = {}): PolicyRequest => ({
  id: 'req-1',
  user_id: 'user-1',
  store: 'vatan',
  product_url: url,
  product_hash: productHash(url),
  order_ref_hash: orderHash,
  claimed_price: 7649900,
  currency: 'TRY',
  purchased_at: '2026-11-18T10:00:00Z',
  wallet_address: wallet.toBase58(),
  ...over,
});

const pagePrice = (price: number): PriceRead => ({ ok: true, price, currency: 'TRY', source: 'embedded', title: 'TCL 75C6K', inStock: null, seller: null });
const pool = (over: Partial<PoolState> = {}): PoolState => ({ agent: agentKey, usdcMint: agentKey, vault: agentKey, currency: 'TRY', kurusPerUsdc: 4800n, claimGraceSecs: 0, capUsdc: 5_000_000n, reserves: 500_000_000n, totalShares: 500_000_000n, outstandingExposure: 0n, maxExposureRatioBps: 5000, ...over });
const policyState = (over: Partial<PolicyState> = {}): PolicyState => ({
  user: wallet,
  productHash: Buffer.from(productHash(url), 'hex'),
  orderRefHash: Buffer.from(orderHash, 'hex'),
  purchasePrice: 7649900n,
  capUsdc: 5_000_000n,
  startTs: 1_800_000_000,
  expiryTs: 1_802_592_000,
  ...over,
});

/** Fake chain + page. `onChain` is the policy account (null until createPolicy runs). */
function deps(opts: { read?: PriceRead; pool?: PoolState; onChain?: PolicyState | null; createError?: unknown } = {}) {
  let onChain = opts.onChain ?? null;
  const sent: { purchasePrice: bigint; user: PublicKey }[] = [];
  const d: Deps = {
    readPrice: async () => opts.read ?? pagePrice(7649900),
    chain: {
      agentKey,
      policyPda: () => new PublicKey('11111111111111111111111111111112'),
      policy: async () => onChain,
      pool: async () => opts.pool ?? pool(),
      createPolicy: async (a) => {
        if (opts.createError) throw opts.createError;
        sent.push(a);
        onChain = policyState({ purchasePrice: a.purchasePrice });
        return 'sig-new';
      },
      firstSignature: async () => 'sig-old',
    },
  };
  return { d, sent };
}

test('priceMatches: ±2% of the claimed price, inclusive', () => {
  assert.equal(priceMatches(100000, 102000), true);
  assert.equal(priceMatches(100000, 98000), true);
  assert.equal(priceMatches(100000, 102001), false);
  assert.equal(priceMatches(100000, 97999), false);
});

test('accepts and creates the policy with the observed price, not the claimed one', async () => {
  const { d, sent } = deps({ read: pagePrice(7600000) }); // 0.65% below the claim
  const out = await decide(request(), d);
  assert.equal(out.kind, 'accepted');
  assert.equal(sent.length, 1);
  assert.equal(sent[0].purchasePrice, 7600000n);
  assert.ok(sent[0].user.equals(wallet));
  if (out.kind === 'accepted') {
    assert.equal(out.observedPrice, 7600000);
    assert.equal(out.txSignature, 'sig-new');
    assert.equal(out.recovered, false);
  }
});

test('rejects a price more than 2% off, without sending anything', async () => {
  const { d, sent } = deps({ read: pagePrice(6884900) });
  const out = await decide(request(), d);
  assert.deepEqual([out.kind, out.kind === 'rejected' && out.reason, out.kind === 'rejected' && out.observedPrice], ['rejected', 'price_mismatch', 6884900]);
  assert.equal(sent.length, 0);
});

test('rejects when the pool exposure limit is full', async () => {
  // 250 USDC allowed (50% of 500); 248 already out + 5 cap breaks it.
  const { d, sent } = deps({ pool: pool({ outstandingExposure: 248_000_000n }) });
  const out = await decide(request(), d);
  assert.equal(out.kind === 'rejected' && out.reason, 'exposure_limit');
  assert.equal(sent.length, 0);
});

test('maps the on-chain ExposureLimit error to exposure_limit', async () => {
  const { d } = deps({ createError: { error: { errorCode: { code: 'ExposureLimit' } }, message: 'x' } });
  const out = await decide(request(), d);
  assert.equal(out.kind === 'rejected' && out.reason, 'exposure_limit');
});

test('a network error while sending is retried, not rejected', async () => {
  const { d } = deps({ createError: new Error('fetch failed') });
  const out = await decide(request(), d);
  assert.equal(out.kind, 'retry');
});

test('recovers a policy we created before a crash, without sending again', async () => {
  const { d, sent } = deps({ onChain: policyState({ purchasePrice: 7600000n }) });
  const out = await decide(request(), d);
  assert.equal(out.kind, 'accepted');
  assert.equal(sent.length, 0);
  if (out.kind === 'accepted') {
    assert.equal(out.recovered, true);
    assert.equal(out.observedPrice, 7600000);
    assert.equal(out.txSignature, 'sig-old');
  }
});

test('an existing policy for another wallet means already_protected', async () => {
  const { d, sent } = deps({ onChain: policyState({ user: Keypair.generate().publicKey }) });
  const out = await decide(request(), d);
  assert.equal(out.kind === 'rejected' && out.reason, 'already_protected');
  assert.equal(sent.length, 0);
});

test('store unreachable is retried; a 404 page and a page without a price are rejected', async () => {
  assert.equal((await decide(request(), deps({ read: { ok: false, kind: 'unreachable', detail: 'HTTP 503' } }).d)).kind, 'retry');
  const gone = await decide(request(), deps({ read: { ok: false, kind: 'gone', detail: 'HTTP 404' } }).d);
  assert.equal(gone.kind === 'rejected' && gone.reason, 'not_a_product_page');
  const noPrice = await decide(request(), deps({ read: { ok: false, kind: 'no_price', detail: 'none' } }).d);
  assert.equal(noPrice.kind === 'rejected' && noPrice.reason, 'fetch_failed');
});

test('inconsistent request rows are rejected as internal_error', async () => {
  for (const bad of [{ wallet_address: 'not-a-key' }, { product_hash: 'cd'.repeat(32) }, { store: 'mediamarkt' }, { currency: 'USD' }]) {
    const { d, sent } = deps();
    const out = await decide(request(bad), d);
    assert.equal(out.kind === 'rejected' && out.reason, 'internal_error', JSON.stringify(bad));
    assert.equal(sent.length, 0);
  }
});

test('does not sign if the pool expects a different agent key', async () => {
  const { d, sent } = deps({ pool: pool({ agent: Keypair.generate().publicKey }) });
  assert.equal((await decide(request(), d)).kind, 'retry');
  assert.equal(sent.length, 0);
});

// The purchase check (#127): a demo-store order must be a sale the affiliate network saw.
const demoUrl = normalizeUrl('https://demo.cashdiff.com/products/volt-powerbank');
const demoRequest = () => request({ store: 'demo', product_url: demoUrl, product_hash: productHash(demoUrl) });

test('purchase check: a demo order the affiliate network saw is protected', async () => {
  for (const status of ['sale_pending', 'confirmed'] as const) {
    const { d, sent } = deps();
    const asked: string[] = [];
    d.sale = async (hash) => (asked.push(hash), status);
    assert.equal((await decide(demoRequest(), d)).kind, 'accepted', status);
    assert.deepEqual(asked, [orderHash]);
    assert.equal(sent.length, 1);
  }
});

test('purchase check: no sale, or a returned order, is rejected before reading the page or sending', async () => {
  for (const status of [null, 'reversed'] as SaleStatus[]) {
    const { d, sent } = deps();
    let reads = 0;
    d.readPrice = async () => (reads++, pagePrice(7649900));
    d.sale = async () => status;
    const out = await decide(demoRequest(), d);
    assert.equal(out.kind === 'rejected' && out.reason, 'purchase_unverified', String(status));
    assert.equal(reads, 0);
    assert.equal(sent.length, 0);
  }
});

test('purchase check: Vatan stays self-declared, and the check is off without sale()', async () => {
  const { d } = deps();
  d.sale = async () => null;
  assert.equal((await decide(request(), d)).kind, 'accepted'); // vatan: no sales feed to check
  assert.equal((await decide(demoRequest(), deps().d)).kind, 'accepted'); // PURCHASE_CHECK off
});

test('returnedPolicies: only active policies whose latest event is reversed', () => {
  const active = [{ order_ref_hash: 'a' }, { order_ref_hash: 'b' }, { order_ref_hash: 'c' }];
  const events = [
    { order_ref_hash: 'a', status: 'sale_pending', created_at: '2026-12-09T10:00:00Z' },
    { order_ref_hash: 'a', status: 'reversed', created_at: '2026-12-09T10:05:00Z' },
    { order_ref_hash: 'b', status: 'reversed', created_at: '2026-12-09T10:00:00Z' },
    { order_ref_hash: 'b', status: 'sale_pending', created_at: '2026-12-09T10:06:00Z' }, // return undone
  ];
  assert.deepEqual(returnedPolicies(active, events), [{ order_ref_hash: 'a' }]);
});
