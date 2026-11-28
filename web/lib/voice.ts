import type { Lang } from "../app/i18n-copy.ts";
import type { Item } from "./items.ts";
import { itemName, lowestPrice } from "./item-display.ts";
import { formatTry, formatUsdc } from "./money.ts";

export function protectionStatus(item: Item, lang: Lang, now = Date.now()) {
  const state = item.payout
    ? "paid"
    : item.status === "active"
      ? item.drop ? "confirming" : "no_drop"
      : item.status;
  const hasReadings = item.lowestSeen !== null || item.prices.length > 0;

  return {
    // The dashboard's title fallback is a URL, which must never leave the browser here.
    product: item.title.trim() ? itemName(item) : lang === "tr" ? "ürün" : "product",
    state,
    paidTry: formatTry(item.purchasePrice, lang),
    lowestTry: hasReadings ? formatTry(lowestPrice(item), lang) : null,
    drop: item.drop ? {
      priceTry: formatTry(item.drop.price, lang),
      seenAt: item.drop.seenAt,
      earliestPayoutAt: item.drop.payableAt,
      secondCheckDue: item.drop.payableAt !== null && now >= Date.parse(item.drop.payableAt),
    } : null,
    payout: item.payout ? {
      usdc: formatUsdc(item.payout.amountUsdc, lang),
      paidAt: item.payout.paidAt,
    } : null,
    expiresAt: item.expiresAt,
    now: new Date(now).toISOString(),
  };
}
