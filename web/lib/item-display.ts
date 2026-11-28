import type { Item } from "./items.ts";
import { lowestSince } from "./progress.ts";

/** The product title, or its URL until the agent has read one. */
export const itemName = (item: Item) => item.title || item.url.replace(/^https?:\/\//, "");

/** Lowest price seen since purchase; the purchase price when there are no readings yet. */
export const lowestPrice = (item: Item) =>
  Math.min(
    lowestSince(item.prices, item.purchasedAt, item.purchasePrice),
    item.lowestSeen ?? Infinity,
  );
