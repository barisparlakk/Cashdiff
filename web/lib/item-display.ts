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

/**
 * The price a payout is (or would be) based on, so the difference shown matches what the program
 * pays: it pays once, on the drop that held (the higher of two attested prices), not on the
 * lowest price ever seen.
 * - Paid: the price its claim used (the lowest seen if we couldn't read it).
 * - Active with a drop the agent is confirming: that drop's price.
 * - Otherwise nothing is due yet, so the purchase price (a difference of 0): a dip that
 *   recovered pays nothing.
 */
export function payoutPrice(item: Item): number {
  if (item.payout) return item.paidOnPrice ?? lowestPrice(item);
  if (item.status === "active" && item.drop) return Math.min(item.drop.price, item.purchasePrice);
  return item.purchasePrice;
}
