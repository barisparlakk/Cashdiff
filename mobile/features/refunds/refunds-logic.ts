// The rules behind the Refunds screen (docs/INTERFACES.md §15, "What a refund is really worth").
// Pure, so they're tested without React, Supabase or the network.

export type RateDay = { day: string; kurus_per_usdc: number }

export type Market = {
  kurus_per_usdc: number
  at: string
  history: RateDay[]
  attribution: { text: string; url: string }
}

export type Payout = {
  policyId: string
  amountUsdc: number // micro-USDC
  createdAt: string
  tx: string | null
  title: string | null
  store: string | null
}

export type Worth = {
  /** What the refund was worth in lira on the day it was paid, in kuruş. Null if that day has no rate. */
  thenKurus: number | null
  /** What the same USDC is worth in lira today, in kuruş. */
  nowKurus: number
  /** now − then. Positive means the USDC gained against the lira. Null when `then` is unknown. */
  diffKurus: number | null
}

/** The UTC day of a timestamp, "YYYY-MM-DD". The market history is keyed by UTC day, not local. */
export function utcDay(at: string | Date): string {
  return new Date(at).toISOString().slice(0, 10)
}

/**
 * The rate for a UTC day: that day's, or the nearest earlier day's (§15). `history` is oldest first.
 * Null when the day is before the first entry, so the screen hides "then" instead of guessing.
 */
export function rateOnDay(history: RateDay[], day: string): number | null {
  let found: number | null = null
  for (const entry of history) {
    if (entry.day > day) break
    found = entry.kurus_per_usdc
  }
  return found
}

/** micro-USDC × kuruş per USDC → kuruş, rounded down like the payout formula (§1). */
export function usdcToKurus(amountUsdc: number, kurusPerUsdc: number): number {
  return Math.floor((amountUsdc * kurusPerUsdc) / 1_000_000)
}

export function worth(payout: Pick<Payout, 'amountUsdc' | 'createdAt'>, market: Market): Worth {
  const rateThen = rateOnDay(market.history, utcDay(payout.createdAt))
  const nowKurus = usdcToKurus(payout.amountUsdc, market.kurus_per_usdc)
  const thenKurus = rateThen === null ? null : usdcToKurus(payout.amountUsdc, rateThen)
  return { thenKurus, nowKurus, diffKurus: thenKurus === null ? null : nowKurus - thenKurus }
}

/** Sums over all payouts. "then" counts only payouts whose day has a rate, and so does "now" in the diff. */
export function totals(payouts: Payout[], market: Market | null) {
  const usdc = payouts.reduce((sum, p) => sum + p.amountUsdc, 0)
  if (!market) return { usdc, nowKurus: null, thenKurus: null, diffKurus: null }
  let nowKurus = 0
  let thenKurus = 0
  let diffKurus = 0
  let known = 0
  for (const p of payouts) {
    const w = worth(p, market)
    nowKurus += w.nowKurus
    if (w.thenKurus !== null && w.diffKurus !== null) {
      thenKurus += w.thenKurus
      diffKurus += w.diffKurus
      known++
    }
  }
  return { usdc, nowKurus, thenKurus: known ? thenKurus : null, diffKurus: known ? diffKurus : null }
}

/** How many days of history cover the oldest payout, clamped to what `market` accepts (1–365). */
export function daysNeeded(payouts: Pick<Payout, 'createdAt'>[], now: Date): number {
  if (payouts.length === 0) return 1
  const oldest = Math.min(...payouts.map((p) => Date.parse(utcDay(p.createdAt))))
  const today = Date.parse(utcDay(now))
  const days = Math.floor((today - oldest) / 86_400_000) + 1
  return Math.min(365, Math.max(1, days))
}

/** micro-USDC → "12,50 USDC" (Turkish decimal comma, two places, rounded down). */
export function formatUsdc(amountUsdc: number): string {
  const cents = Math.floor(amountUsdc / 10_000)
  const whole = Math.floor(cents / 100)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, '.')
  return `${whole},${String(cents % 100).padStart(2, '0')} USDC`
}

/** Sum the raw amounts of the token accounts an owner holds for one mint. No account is 0. */
export function sumTokenAmounts(accounts: { account: { data: unknown } }[]): number {
  let total = 0
  for (const a of accounts) {
    const amount = (a.account.data as { parsed?: { info?: { tokenAmount?: { amount?: string } } } })?.parsed?.info
      ?.tokenAmount?.amount
    if (amount) total += Number(amount)
  }
  return total
}

/** A signed lira difference: "+1,20 ₺", "−0,40 ₺" or "0,00 ₺". */
export function formatDiff(kurus: number, formatKurus: (k: number) => string): string {
  if (kurus === 0) return formatKurus(0)
  return `${kurus > 0 ? '+' : '−'}${formatKurus(Math.abs(kurus))}`
}
