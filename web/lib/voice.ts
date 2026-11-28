import type { Lang } from "../app/i18n-copy.ts";
import type { Item } from "./items.ts";
import { itemName, lowestPrice } from "./item-display.ts";
import { formatDateTime, formatTry, formatUsdc } from "./money.ts";

export function protectionStatus(item: Item, lang: Lang, now = Date.now()) {
  const state = item.payout
    ? "paid"
    : item.status === "active"
      ? item.drop ? "confirming" : "no_drop"
      : item.status;
  const hasReadings = item.lowestSeen !== null || item.prices.length > 0;
  // Times in the shopper's local time and the conversation language, always with the date
  // ("29 Kas 14:05"), so the agent can compare them with `now`. Raw ISO strings are UTC, so the
  // voice would read a Turkish shopper a time three hours off.
  const when = (iso: string) => formatDateTime(iso, lang);

  return {
    // The dashboard's title fallback is a URL, which must never leave the browser here.
    product: item.title.trim() ? itemName(item) : lang === "tr" ? "ürün" : "product",
    state,
    paidTry: formatTry(item.purchasePrice, lang),
    lowestTry: hasReadings ? formatTry(lowestPrice(item), lang) : null,
    drop: item.drop ? {
      priceTry: formatTry(item.drop.price, lang),
      seenAt: when(item.drop.seenAt),
      earliestPayoutAt: item.drop.payableAt ? when(item.drop.payableAt) : null,
      secondCheckDue: item.drop.payableAt !== null && now >= Date.parse(item.drop.payableAt),
    } : null,
    payout: item.payout ? {
      usdc: formatUsdc(item.payout.amountUsdc, lang),
      paidAt: item.payout.paidAt ? when(item.payout.paidAt) : null,
    } : null,
    expiresAt: item.expiresAt ? when(item.expiresAt) : null,
    now: when(new Date(now).toISOString()),
  };
}
