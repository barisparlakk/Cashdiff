import { test } from "node:test";
import assert from "node:assert/strict";
import type { Item } from "./items.ts";
import { itemName } from "./item-display.ts";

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
