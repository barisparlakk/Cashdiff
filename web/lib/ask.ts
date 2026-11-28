// "Ask CashDiff" (ElevenLabs voice agent, issue #64): the answer to the agent's
// `get_protection_status` tool for the one protection the shopper picked. Pure and tested.
//
// Plain fields a voice model can read out: prices in TL, payouts in USDC, times as minutes
// from now. No emails, wallet addresses, transaction or order references, account or policy IDs.
import type { Item } from "./items";

type Status = Record<string, string | number | boolean | null | undefined>;

const tl = (kurus: number) => Math.round(kurus) / 100;
const usdc = (micro: number) => Math.round(micro / 10_000) / 100; // 2 decimals
const minutesBetween = (fromMs: number, toMs: number) => Math.max(0, Math.ceil((toMs - fromMs) / 60_000));
const minutesAgo = (iso: string, now: number) => Math.max(0, Math.floor((now - Date.parse(iso)) / 60_000));

const SECOND_CHECK_RULE =
  "CashDiff pays only after a second price check finds the price still below the purchase price, at least the protection's gap after the first lower price. If the price goes back up before then, nothing is paid for that dip.";

/** What the agent may say about this protection, or `unavailable` if it isn't loaded. */
export function protectionStatus(item: Item | null, now: number): Status {
  if (!item) return { status: "unavailable" };
  const base: Status = {
    product: item.title || undefined,
    store: item.store,
    purchase_price_tl: tl(item.purchasePrice),
  };

  switch (item.status) {
    case "pending":
      return { ...base, status: "checking_purchase" };
    case "rejected":
      return { ...base, status: "not_protected", reason: item.reason ?? "unknown" };
    case "expired":
      return { ...base, status: "expired" };
    case "cancelled":
      return { ...base, status: "cancelled" };
    case "paid":
      return item.payout
        ? {
            ...base,
            status: "paid",
            payout_usdc: usdc(item.payout.amountUsdc),
            paid_minutes_ago: item.payout.paidAt ? minutesAgo(item.payout.paidAt, now) : null,
          }
        : { ...base, status: "paid_amount_unconfirmed" };
  }

  // Active.
  const active: Status = {
    ...base,
    lowest_price_since_purchase_tl: item.lowestSeen !== null ? tl(item.lowestSeen) : null,
    protection_ends_in_days: item.expiresAt ? Math.round((Date.parse(item.expiresAt) - now) / 86_400_000) : null,
    cap_usdc: item.capUsdc !== null ? usdc(item.capUsdc) : null,
  };
  if (!item.drop) return { ...active, status: "protected_no_drop" };

  const due = item.drop.payableAt ? Date.parse(item.drop.payableAt) : null;
  return {
    ...active,
    status: due !== null && now >= due ? "second_check_due" : "waiting_for_second_check",
    lower_price_tl: tl(item.drop.price),
    lower_price_seen_minutes_ago: minutesAgo(item.drop.seenAt, now),
    second_check_earliest_in_minutes: due !== null ? minutesBetween(now, due) : null,
    second_check_condition: `Only if the price stays below ${tl(item.purchasePrice)} TL until then. ${SECOND_CHECK_RULE}`,
  };
}
