import { test } from "node:test";
import assert from "node:assert/strict";
import { protectionStatus } from "./voice.ts";
import { formatTry, formatUsdc, formatWhen } from "./money.ts";
import type { Item } from "./items.ts";

const NOW = Date.parse("2026-11-28T12:00:00Z");
const at = (m: number) => new Date(NOW + m * 60_000).toISOString();

const item = (over: Partial<Item> = {}): Item => ({
  key: "pol-1",
  title: "Aurora ANC",
  url: "https://demo.cashdiff.com/products/aurora",
  store: "demo",
  purchasePrice: 249_900,
  purchasedAt: at(-60),
  status: "active",
  reason: null,
  productId: "prod-1",
  startsAt: at(-59),
  expiresAt: at(30 * 24 * 60),
  capUsdc: 5_000_000,
  policyPubkey: "8ciXUpdWYjFfuHMAEWqrCrCbMuMxGMhcNTtc6b5PmQ4G",
  createTx: "5FSih65F",
  prices: [],
  lowestSeen: null,
  drop: null,
  payout: null,
  ...over,
});

test("active without a recorded lower price is no_drop", () => {
  const s = protectionStatus(item(), "en", NOW);
  assert.equal(s.state, "no_drop");
  assert.equal(s.product, "Aurora ANC");
  assert.equal(s.paidTry, formatTry(249_900, "en"));
  assert.equal(s.lowestTry, formatTry(249_900, "en")); // no readings: the purchase price
  assert.equal(s.drop, null);
  assert.equal(s.payout, null);
  assert.ok(s.expiresAt);
  assert.equal(s.now, formatWhen(new Date(NOW).toISOString(), "en", NOW));
});

test("a recorded lower price is confirming, with the earliest payout time", () => {
  const s = protectionStatus(
    item({ drop: { price: 199_900, seenAt: at(-1), payableAt: at(30) }, lowestSeen: 199_900 }),
    "tr",
    NOW,
  );
  assert.equal(s.state, "confirming");
  assert.equal(s.lowestTry, formatTry(199_900, "tr"));
  assert.deepEqual(s.drop, {
    priceTry: formatTry(199_900, "tr"),
    seenAt: formatWhen(at(-1), "tr", NOW),
    earliestPayoutAt: formatWhen(at(30), "tr", NOW),
    secondCheckDue: false,
  });
});

test("once the earliest payout time has passed, the second check is due", () => {
  const s = protectionStatus(item({ drop: { price: 199_900, seenAt: at(-40), payableAt: at(-10) } }), "en", NOW);
  assert.equal(s.state, "confirming");
  assert.equal((s.drop as { secondCheckDue: boolean }).secondCheckDue, true);
});

test("an unknown gap gives no earliest time and no second check yet", () => {
  const s = protectionStatus(item({ drop: { price: 199_900, seenAt: at(-1), payableAt: null } }), "en", NOW);
  assert.deepEqual(
    { at: (s.drop as { earliestPayoutAt: unknown }).earliestPayoutAt, due: (s.drop as { secondCheckDue: boolean }).secondCheckDue },
    { at: null, due: false },
  );
});

test("paid reports the confirmed amount in USDC", () => {
  const s = protectionStatus(item({ status: "paid", payout: { amountUsdc: 3_950_000, tx: "sig", paidAt: at(-10) } }), "en", NOW);
  assert.equal(s.state, "paid");
  assert.deepEqual(s.payout, { usdc: formatUsdc(3_950_000, "en"), paidAt: formatWhen(at(-10), "en", NOW) });
});

test("paid without a confirmed amount never states one", () => {
  const s = protectionStatus(item({ status: "paid", payout: null }), "en", NOW);
  assert.equal(s.state, "paid");
  assert.equal(s.payout, null);
});

test("other statuses map one to one", () => {
  for (const status of ["pending", "rejected", "expired", "cancelled"] as const) {
    assert.equal(protectionStatus(item({ status }), "en", NOW).state, status);
  }
});

test("a missing row is reported as unavailable", () => {
  assert.deepEqual(protectionStatus(null, "en", NOW), { error: "unavailable" });
});

test("the tool output never holds the URL, order, wallet, transaction, IDs or an email", () => {
  const outs = [
    item(),
    item({ drop: { price: 199_900, seenAt: at(-1), payableAt: at(30) } }),
    item({ status: "paid", payout: { amountUsdc: 3_950_000, tx: "5xSecretTxSig", paidAt: at(-10) } }),
  ].map((i) => JSON.stringify(protectionStatus(i, "en", NOW)));
  for (const out of outs) assert.doesNotMatch(out, /demo\.cashdiff|8ciXUpdW|5FSih65F|5xSecretTxSig|pol-1|prod-1|@/);
});
