// Pure rules for payout celebration tracking: remembers celebrated refund IDs per user and
// marks pre-existing refunds as seen on first install so old payouts never pop up.
import { Market, Payout, usdcToKurus } from './refunds-logic'

export const SEEN_REFUNDS_KEY_PREFIX = 'cashdiff.seenRefunds.v1'

export function seenRefundsStorageKey(userId: string): string {
  return `${SEEN_REFUNDS_KEY_PREFIX}.${userId}`
}

/**
 * Parses the stored JSON array of celebrated refund IDs.
 * Returns `null` when never initialized (first install) or malformed so existing payouts are seeded silently.
 */
export function parseSeenRefundIds(raw: string | null | undefined): string[] | null {
  if (raw === null || raw === undefined) return null
  try {
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return null
    return parsed.filter((item): item is string => typeof item === 'string' && item.length > 0)
  } catch {
    return null
  }
}

/**
 * Reconciles the currently loaded payouts against previously seen refund IDs.
 * - First install (`storedIds === null`): marks all pre-existing refunds as seen without celebrating them,
 *   unless a refund just arrived via a live foreground push (`pushedPolicyIds`).
 * - Subsequent loads (`storedIds !== null`): celebrates every payout whose `policyId` has not been seen yet.
 */
export function reconcileSeenRefunds(opts: {
  payouts: Payout[]
  storedIds: string[] | null
  pushedPolicyIds?: ReadonlySet<string>
}): { toCelebrate: Payout[]; nextSeenIds: string[] } {
  const { payouts, pushedPolicyIds, storedIds } = opts
  const payoutIds = payouts.map((p) => p.policyId)

  if (storedIds === null) {
    const toCelebrate = pushedPolicyIds?.size ? payouts.filter((p) => pushedPolicyIds.has(p.policyId)) : []
    return {
      toCelebrate,
      nextSeenIds: Array.from(new Set(payoutIds)),
    }
  }

  const seen = new Set(storedIds)
  const toCelebrate = payouts.filter((p) => !seen.has(p.policyId))
  return {
    toCelebrate,
    nextSeenIds: Array.from(new Set([...storedIds, ...payoutIds])),
  }
}

/**
 * The sample behind "Örnek iade": the demo headphones paid at ₺1.299,00, now ₺1.149,00, so the
 * difference is ₺150,00 (about 2,93 test USDC), the same example the website shows. Display only:
 * it is never a real payout, so it never reaches a queue, a seen-marker or the refunds history.
 */
export const PREVIEW_REFUND = {
  paidKurus: 129_900,
  nowKurus: 114_900,
  diffKurus: 15_000,
  amountUsdc: 2_930_000, // micro-USDC
} as const

/** Today's TL value of a payout in kuruş using the loaded market rate, or null when rate is unavailable. */
export function payoutTlKurus(payout: Pick<Payout, 'amountUsdc'>, market: Market | null | undefined): number | null {
  if (!market || !Number.isFinite(market.kurus_per_usdc)) return null
  return usdcToKurus(payout.amountUsdc, market.kurus_per_usdc)
}
