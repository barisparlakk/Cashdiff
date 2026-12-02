import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bestPair, payoutUsdc, readCounts, shouldAttest, staleAttestations, unneededAttestations, type Attestation, type Policy, type Read } from './drops.js';

const DAY = 86_400;
const RATE = 4800; // kuruş per USDC (devnet pool)
const T0 = 1_800_000_000;

const policy = (over: Partial<Policy> = {}): Policy => ({
  pubkey: 'pol',
  purchasePrice: 349900, // 3.499 TL
  startTs: T0,
  expiryTs: T0 + 30 * DAY,
  gapSecs: DAY,
  capUsdc: 5_000_000,
  seller: null,
  ...over,
});
let n = 0;
const att = (price: number, observedTs: number, usable = true): Attestation => ({ pubkey: `att${n++}`, price, observedTs, usable });
const read = (price: number, observedTs: number, over: Partial<Read> = {}): Read => ({ price, observedTs, inStock: true, seller: null, ...over });

test('payout matches the program: floor(diff × 1e6 / rate), capped', () => {
  assert.equal(payoutUsdc(policy(), 340000, RATE), Math.floor((9900 * 1e6) / RATE)); // 99 TL → 2.0625 USDC
  assert.equal(payoutUsdc(policy(), 100000, RATE), 5_000_000); // capped at 5 USDC
  assert.equal(payoutUsdc(policy(), 349900, RATE), 0);
});

test('bestPair needs the gap, both prices below purchase, both inside the window', () => {
  const p = policy();
  assert.equal(bestPair(p, [att(300000, T0 + 10), att(300000, T0 + 10 + DAY - 1)], RATE), null, 'gap 1s short');
  assert.equal(bestPair(p, [att(300000, T0 - 5), att(300000, T0 + DAY)], RATE), null, 'a before the policy started');
  assert.equal(bestPair(p, [att(300000, T0 + 10), att(350000, T0 + 10 + DAY)], RATE), null, 'b not below purchase');
  assert.equal(bestPair(p, [att(300000, T0 + 10, false), att(300000, T0 + 10 + DAY)], RATE), null, 'old agent key');
  const pair = bestPair(p, [att(300000, T0 + 10), att(310000, T0 + 10 + DAY)], RATE);
  assert.ok(pair);
  assert.equal(pair.payoutUsdc, payoutUsdc(p, 310000, RATE), 'pays on the higher of the two');
});

test('bestPair picks the pair that pays most', () => {
  const p = policy();
  const a = att(330000, T0 + 10);
  const b = att(320000, T0 + 10 + DAY);
  const c = att(300000, T0 + 10 + 2 * DAY);
  const pair = bestPair(p, [a, b, c], RATE)!;
  assert.deepEqual([pair.a.pubkey, pair.b.pubkey], [b.pubkey, c.pubkey]);
});

test('a recovery makes earlier below-price attestations stale', () => {
  const p = policy();
  const a = att(300000, T0 + 10);
  assert.deepEqual(staleAttestations(read(349900, T0 + 100), [p], [a]), [a], 'back at the purchase price');
  assert.deepEqual(staleAttestations(read(320000, T0 + 100), [p], [a]), [], 'still below');
  // Two policies: the read is above the cheaper one's purchase price, so the attestation that was
  // below it can't be paired across this read any more.
  const cheap = policy({ pubkey: 'cheap', purchasePrice: 310000 });
  assert.deepEqual(staleAttestations(read(320000, T0 + 100), [p, cheap], [a]), [a]);
});

test('attest only to start or complete a pair', () => {
  const p = policy();
  assert.equal(shouldAttest(read(349900, T0 + 10), [p], []).attest, false, 'not below');
  assert.equal(shouldAttest(read(300000, T0 + 10), [p], []).attest, true, 'first one');
  const a = att(300000, T0 + 10);
  assert.equal(shouldAttest(read(300000, T0 + 3600), [p], [a]).attest, false, 'gap not reached');
  assert.equal(shouldAttest(read(305000, T0 + 10 + DAY), [p], [a]).attest, true, 'completes the pair');
});

test('the demo policy (60 s gap) gets its pair a minute apart', () => {
  const p = policy({ gapSecs: 60 });
  const a = att(300000, T0 + 10);
  assert.equal(shouldAttest(read(300000, T0 + 40), [p], [a]).attest, false);
  assert.equal(shouldAttest(read(300000, T0 + 70), [p], [a]).attest, true);
  assert.ok(bestPair(p, [a, att(300000, T0 + 70)], RATE));
});

test('out of stock or another seller: no attestation', () => {
  const p = policy({ seller: 'Vatan Bilgisayar' });
  assert.equal(readCounts(read(300000, T0 + 10, { inStock: false }), p), false);
  assert.equal(readCounts(read(300000, T0 + 10, { seller: 'Başka Satıcı' }), p), false);
  assert.equal(readCounts(read(300000, T0 + 10, { seller: 'vatan bilgisayar ' }), p), true);
  assert.equal(readCounts(read(300000, T0 + 10, { seller: null }), p), true, 'page names no seller');
  assert.equal(shouldAttest(read(300000, T0 + 10, { inStock: false }), [p], []).attest, false);
});

test('attestations no active policy can use are closed', () => {
  const p = policy();
  const inside = att(300000, T0 + 10);
  const before = att(300000, T0 - 10);
  const above = att(360000, T0 + 20);
  assert.deepEqual(unneededAttestations([p], [inside, before, above]), [before, above]);
  assert.deepEqual(unneededAttestations([], [inside]), [inside], 'no active policy left');
});

test('watcher runs every 20 s, and backs off when the RPC fails: 120 s, doubling, at most 10 min', async () => {
  const { watchDelaySecs } = await import('./watch.js');
  assert.deepEqual([0, 1, 2, 3, 4, 10].map(watchDelaySecs), [20, 120, 240, 480, 600, 600]);
});
