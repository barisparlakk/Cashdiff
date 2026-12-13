import type { Lang } from "../app/i18n-copy.ts";
import type { Item } from "./items.ts";
import { itemName, lowestPrice } from "./item-display.ts";
import { formatDate, formatDateTime, formatPrice, formatUsdc } from "./money.ts";

export function protectionStatus(item: Item, lang: Lang, now = Date.now(), rate?: number) {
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
    product: item.title.trim() ? itemName(item, lang) : lang === "tr" ? "ürün" : "product",
    state,
    // Keep the voice tool’s existing field names. The currency symbol follows the dashboard.
    paidTry: formatPrice(item.purchasePrice, lang, rate),
    lowestTry: hasReadings ? formatPrice(lowestPrice(item), lang, rate) : null,
    drop: item.drop ? {
      priceTry: formatPrice(item.drop.price, lang, rate),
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

/** The most recent purchases the agent sees in one call. */
export const MAX_PURCHASES = 20;

/**
 * The tool output for a call about all of the shopper's purchases (docs/INTERFACES.md §14):
 * newest first, at most MAX_PURCHASES, with one `now` for the whole list.
 */
export function protectionList(items: Item[], lang: Lang, now = Date.now(), rate?: number) {
  const newest = [...items]
    .sort((a, b) => Date.parse(b.purchasedAt) - Date.parse(a.purchasedAt))
    .slice(0, MAX_PURCHASES);
  return {
    purchases: newest.map(item => {
      const status = protectionStatus(item, lang, now, rate);
      return {
        product: status.product,
        // The date tells two purchases with the same (or a generic) name apart.
        boughtOn: formatDate(item.purchasedAt, lang),
        state: status.state,
        paidTry: status.paidTry,
        lowestTry: status.lowestTry,
        drop: status.drop,
        payout: status.payout,
        expiresAt: status.expiresAt,
      };
    }),
    now: formatDateTime(new Date(now).toISOString(), lang),
  };
}
