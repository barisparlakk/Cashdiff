import { test } from "node:test";
import assert from "node:assert/strict";
import type { Item } from "./items.ts";
import { protectionStatus } from "./voice.ts";
import { formatTry, formatUsdc } from "./money.ts";

const now = Date.parse("2026-11-28T12:00:00.000Z");
const item: Item = {
  key: "private-purchase-id",
  title: "Aurora ANC",
  url: "https://store.example/products/private-product",
  store: "demo",
  purchasePrice: 249_900,
  purchasedAt: "2026-11-28T10:00:00.000Z",
  status: "active",
  reason: null,
  productId: "private-product-id",
  startsAt: "2026-11-28T10:01:00.000Z",
  expiresAt: "2026-12-28T10:01:00.000Z",
  capUsdc: 5_000_000,
  policyPubkey: "private-policy-pubkey",
  createTx: "private-create-signature",
  prices: [],
  lowestSeen: null,
  drop: null,
  payout: null,
};
const drop = {
  price: 199_900,
  seenAt: "2026-11-28T11:59:00.000Z",
  payableAt: "2026-11-28T12:00:00.000Z",
};
const payout = { amountUsdc: 3_950_000, tx: "private-payout-signature", paidAt: null };

for (const status of ["pending", "rejected", "expired", "cancelled", "paid"] as const) {
  test(`protectionStatus reports ${status}`, () => {
    assert.equal(protectionStatus({ ...item, status }, "en", now).state, status);
  });
}

test("protectionStatus reports no_drop and empty readings", () => {
  assert.deepEqual(protectionStatus(item, "en", now), {
    product: "Aurora ANC",
    state: "no_drop",
    paidTry: formatTry(249_900, "en"),
    lowestTry: null,
    drop: null,
    payout: null,
    expiresAt: item.expiresAt,
    now: "2026-11-28T12:00:00.000Z",
  });
});

test("protectionStatus reports confirming and the second check due at the boundary", () => {
  const result = protectionStatus({ ...item, drop }, "en", now);
  assert.equal(result.state, "confirming");
  assert.deepEqual(result.drop, {
    priceTry: formatTry(drop.price, "en"),
    seenAt: drop.seenAt,
    earliestPayoutAt: drop.payableAt,
    secondCheckDue: true,
  });
});

test("the second check is not due before the earliest payout time", () => {
  assert.equal(protectionStatus({ ...item, drop }, "en", now - 1).drop?.secondCheckDue, false);
});

test("an unknown gap has no earliest payout and no second check due", () => {
  const result = protectionStatus({ ...item, drop: { ...drop, payableAt: null } }, "en", now);
  assert.equal(result.drop?.earliestPayoutAt, null);
  assert.equal(result.drop?.secondCheckDue, false);
});

test("a payout wins over an active status and formats in the conversation language", () => {
  for (const lang of ["en", "tr"] as const) {
    const result = protectionStatus({ ...item, payout, lowestSeen: 199_900 }, lang, now);
    assert.equal(result.state, "paid");
    assert.equal(result.paidTry, formatTry(item.purchasePrice, lang));
    assert.equal(result.lowestTry, formatTry(199_900, lang));
    assert.deepEqual(result.payout, { usdc: formatUsdc(payout.amountUsdc, lang), paidAt: null });
  }
});

test("readings use the existing lowest price rule", () => {
  const prices = [{ price: 209_900, at: "2026-11-28T11:00:00.000Z" }];
  assert.equal(protectionStatus({ ...item, prices }, "en", now).lowestTry, formatTry(209_900, "en"));
});

test("the tool includes no private purchase fields or URL fallback", () => {
  for (const title of [item.title, "", "   "]) {
    for (const lang of ["en", "tr"] as const) {
      const result = protectionStatus({ ...item, title, payout, drop }, lang, now);
      const json = JSON.stringify(result);
      for (const privateValue of [item.url, item.url.replace(/^https?:\/\//, ""), item.policyPubkey!, item.createTx!, payout.tx, item.key, item.productId!]) {
        assert.equal(json.includes(privateValue), false);
      }
      assert.equal(result.product, title.trim() ? title : lang === "tr" ? "ürün" : "product");
      assert.deepEqual(Object.keys(result), ["product", "state", "paidTry", "lowestTry", "drop", "payout", "expiresAt", "now"]);
    }
  }
});
