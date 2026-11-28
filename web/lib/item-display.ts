import type { Lang } from "../app/i18n-copy.ts";
import type { Item } from "./items.ts";
import { lowestSince } from "./progress.ts";

// English names for the demo store's own catalogue, by product slug (the same names as
// demo-store/lib/i18n-copy.ts). The agent saves the Turkish title it reads from the page; real
// stores' names stay as the store wrote them.
const DEMO_NAMES_EN: Record<string, string> = {
  "aurora-anc-kablosuz-kulaklik": "Aurora ANC Wireless Over-Ear Headphones",
  "pulse-2-akilli-saat": "Pulse 2 Smartwatch 44 mm",
  "wave-mini-bluetooth-hoparlor": "Wave Mini Portable Bluetooth Speaker",
  "volt-20000-mah-powerbank": "Volt 20,000 mAh Fast-Charging Power Bank",
  "k87-mekanik-klavye": "K87 RGB Mechanical Keyboard (Turkish Q)",
  "r5-robot-supurge": "R5 Laser-Navigation Robot Vacuum",
};

/** A demo store product's English name, from its URL (`…/products/<slug>`), if it has one. */
function demoNameEn(item: Item): string | null {
  if (item.store !== "demo") return null;
  const slug = item.url.match(/\/products\/([^/?#]+)/)?.[1];
  return (slug && DEMO_NAMES_EN[decodeURIComponent(slug)]) || null;
}

/** The product title (in English for the demo store's products), or its URL until the agent has read one. */
export const itemName = (item: Item, lang?: Lang) =>
  (lang === "en" && demoNameEn(item)) || item.title || item.url.replace(/^https?:\/\//, "");

/** Lowest price seen since purchase; the purchase price when there are no readings yet. */
export const lowestPrice = (item: Item) =>
  Math.min(
    lowestSince(item.prices, item.purchasedAt, item.purchasePrice),
    item.lowestSeen ?? Infinity,
  );
