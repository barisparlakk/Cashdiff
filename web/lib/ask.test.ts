import { test } from "node:test";
import assert from "node:assert/strict";
import { protectionStatus } from "./ask.ts";
import type { Item } from "./items.ts";

const NOW = Date.parse("2026-11-28T12:00:00Z");
const min = (m: number) => new Date(NOW + m * 60_000).toISOString();

const item = (over: Partial<Item> = {}): Item => ({
  key: "pol-1",
  title: "Aurora ANC Kulaklık",
  url: "https://demo.cashdiff.com/products/aurora",
  store: "demo",
  purchasePrice: 240_000,
  purchasedAt: min(-60),
  status: "active",
  reason: null,
  productId: "prod-1",
  startsAt: min(-59),
  expiresAt: min(30 * 24 * 60),
  capUsdc: 5_000_000,
  policyPubkey: "8ciXUpdWYjFfuHMAEWqrCrCbMuMxGMhcNTtc6b5PmQ4G",
  createTx: "5FSih65F",
  prices: [],
  lowestSeen: null,
  drop: null,
  payout: null,
  ...over,
});

test("an active protection without a recorded lower price has no qualifying drop", () => {
  const s = protectionStatus(item(), NOW);
  assert.equal(s.status, "protected_no_drop");
  assert.equal(s.purchase_price_tl, 2400);
  assert.equal(s.protection_ends_in_days, 30);
  assert.equal(s.cap_usdc, 5);
});

test("a recorded lower price waits for the second check, which is conditional", () => {
  const s = protectionStatus(
    item({ drop: { price: 220_000, seenAt: min(-1), payableAt: min(4) }, lowestSeen: 220_000 }),
    NOW,
  );
  assert.equal(s.status, "waiting_for_second_check");
  assert.equal(s.lower_price_tl, 2200);
  assert.equal(s.lower_price_seen_minutes_ago, 1);
  assert.equal(s.second_check_earliest_in_minutes, 4);
  assert.match(String(s.second_check_condition), /stays below/);
});

test("once the earliest second-check time has passed, the payout is being settled", () => {
  const s = protectionStatus(item({ drop: { price: 220_000, seenAt: min(-3), payableAt: min(-1) } }), NOW);
  assert.equal(s.status, "second_check_due");
  assert.equal(s.second_check_earliest_in_minutes, 0);
});

test("a gap that isn't known yet gives no time, only the rule", () => {
  const s = protectionStatus(item({ drop: { price: 220_000, seenAt: min(-1), payableAt: null } }), NOW);
  assert.equal(s.status, "waiting_for_second_check");
  assert.equal(s.second_check_earliest_in_minutes, null);
});

test("a confirmed payout reports the paid amount", () => {
  const s = protectionStatus(item({ status: "paid", payout: { amountUsdc: 3_950_000, tx: "sig", paidAt: min(-10) } }), NOW);
  assert.equal(s.status, "paid");
  assert.equal(s.payout_usdc, 3.95);
  assert.equal(s.paid_minutes_ago, 10);
});

test("paid without a confirmed amount never states an amount", () => {
  const s = protectionStatus(item({ status: "paid", payout: null }), NOW);
  assert.equal(s.status, "paid_amount_unconfirmed");
  assert.equal(s.payout_usdc, undefined);
});

test("pending, rejected, expired and cancelled purchases say so", () => {
  assert.equal(protectionStatus(item({ status: "pending", policyPubkey: null }), NOW).status, "checking_purchase");
  const r = protectionStatus(item({ status: "rejected", reason: "price_mismatch", policyPubkey: null }), NOW);
  assert.equal(r.status, "not_protected");
  assert.equal(r.reason, "price_mismatch");
  assert.equal(protectionStatus(item({ status: "expired" }), NOW).status, "expired");
  assert.equal(protectionStatus(item({ status: "cancelled" }), NOW).status, "cancelled");
});

test("a missing protection is reported as unavailable", () => {
  assert.deepEqual(protectionStatus(null, NOW), { status: "unavailable" });
});

test("the tool output carries no wallet, transaction, order or account data", () => {
  const all = [
    item(),
    item({ drop: { price: 220_000, seenAt: min(-1), payableAt: min(4) } }),
    item({ status: "paid", payout: { amountUsdc: 3_950_000, tx: "5xSecretTxSig", paidAt: min(-10) } }),
  ].map((i) => JSON.stringify(protectionStatus(i, NOW)));
  for (const out of all) {
    assert.doesNotMatch(out, /8ciXUpdW|5FSih65F|5xSecretTxSig|pol-1|prod-1|@/);
  }
});
