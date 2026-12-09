import { test } from "node:test";
import assert from "node:assert/strict";
import type { Item } from "./items.ts";
import { itemName, payoutPrice } from "./item-display.ts";

const demo = {
  title: "Aurora ANC Kablosuz Kulak Üstü Kulaklık",
  url: "https://cashdiff-demo-store.vercel.app/products/aurora-anc-kablosuz-kulaklik",
  store: "demo",
} as Item;

test("a demo store product is named in English on the English panel", () => {
  assert.equal(itemName(demo, "en"), "Aurora ANC Wireless Over-Ear Headphones");
  assert.equal(itemName(demo, "tr"), demo.title);
  assert.equal(itemName(demo), demo.title);
});

test("other stores and unknown demo products keep their own title", () => {
  const vatan = { ...demo, store: "vatan", url: "https://www.vatanbilgisayar.com/products/aurora-anc-kablosuz-kulaklik" } as Item;
  assert.equal(itemName(vatan, "en"), demo.title);
  const unknown = { ...demo, url: "https://cashdiff-demo-store.vercel.app/products/new-thing?ref=x" } as Item;
  assert.equal(itemName(unknown, "en"), demo.title);
});

test("without a title, the URL is shown", () => {
  const untitled = { ...demo, title: "", store: "vatan" } as Item;
  assert.equal(itemName(untitled, "en"), "cashdiff-demo-store.vercel.app/products/aurora-anc-kablosuz-kulaklik");
});

const bought = {
  status: "active",
  purchasePrice: 349_900,
  purchasedAt: "2026-11-19T10:00:00.000Z",
  prices: [
    { price: 349_900, at: "2026-11-19T10:00:00.000Z" },
    { price: 249_900, at: "2026-11-20T03:00:00.000Z" }, // a night dip that recovered
    { price: 349_900, at: "2026-11-20T08:00:00.000Z" },
  ],
  lowestSeen: 249_900,
  drop: null,
  payout: null,
  paidOnPrice: null,
} as unknown as Item;

test("payoutPrice: a dip that recovered pays nothing, so the difference is 0", () => {
  assert.equal(payoutPrice(bought), 349_900);
});

test("payoutPrice: while a drop is being confirmed, it's that drop's price", () => {
  const confirming = { ...bought, drop: { price: 299_900, seenAt: "2026-11-21T10:00:00.000Z", payableAt: null } } as Item;
  assert.equal(payoutPrice(confirming), 299_900);
});

test("payoutPrice: once paid, the price the claim used, even if the price fell further later", () => {
  const paid = {
    ...bought,
    status: "paid",
    lowestSeen: 199_900, // fell further after the payout
    payout: { amountUsdc: 1_000_000, tx: null, paidAt: null },
    paidOnPrice: 299_900,
  } as Item;
  assert.equal(payoutPrice(paid), 299_900);
  // If the claim's prices couldn't be read, fall back to the lowest seen.
  assert.equal(payoutPrice({ ...paid, paidOnPrice: null } as Item), 199_900);
});

test("payoutPrice: expired without a payout has no difference", () => {
  assert.equal(payoutPrice({ ...bought, status: "expired" } as Item), 349_900);
});
