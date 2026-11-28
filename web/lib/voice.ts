// Ask CashDiff (ElevenLabs voice agent, docs/INTERFACES.md §14): the answer to the agent's
// `get_protection_status` tool for the one row the shopper clicked. Pure and tested
// (lib/voice.test.ts). Prices and times are formatted in the dashboard's language, so the voice
// reads them as the screen shows them.
//
// Holds only what §14 lists: product title, state, purchase and lowest price, the drop, the
// payout and expiry. Never the URL, order reference, wallet address, tx signature, email or token.
import type { Item } from "./items.ts";
import { formatDate, formatTry, formatUsdc, formatWhen } from "./money.ts";
import { lowestSince } from "./progress.ts";

type Lang = "tr" | "en";
export type VoiceState = "pending" | "rejected" | "no_drop" | "confirming" | "paid" | "expired" | "cancelled";

export function protectionStatus(item: Item | null, lang: Lang, now = Date.now()) {
  if (!item) return { error: "unavailable" as const };
  const when = (iso: string) => formatWhen(iso, lang, now);
  // Same as lowestPrice() in lib/items.ts (not imported: that module loads the Solana client).
  const lowest = Math.min(lowestSince(item.prices, item.purchasedAt, item.purchasePrice), item.lowestSeen ?? Infinity);
  const state: VoiceState =
    item.status === "active" ? (item.drop ? "confirming" : "no_drop") : item.status;

  return {
    product: item.title || null,
    state,
    paidTry: formatTry(item.purchasePrice, lang),
    lowestTry: formatTry(lowest, lang),
    drop:
      state === "confirming" && item.drop
        ? {
            priceTry: formatTry(item.drop.price, lang),
            seenAt: when(item.drop.seenAt),
            earliestPayoutAt: item.drop.payableAt ? when(item.drop.payableAt) : null,
            secondCheckDue: item.drop.payableAt ? now >= Date.parse(item.drop.payableAt) : false,
          }
        : null,
    payout: item.payout
      ? { usdc: formatUsdc(item.payout.amountUsdc, lang), paidAt: item.payout.paidAt ? when(item.payout.paidAt) : null }
      : null,
    expiresAt: item.expiresAt ? formatDate(item.expiresAt, lang) : null,
    now: when(new Date(now).toISOString()),
  };
}
