// "The price didn't drop, the lira did" (docs/INTERFACES.md §15): a product's price history in lira
// and in dollars (USDC), from our own price reads and CoinGecko's USDC/TRY history. Pure, so it's tested
// without React or the network.
import { rateOnDay, RateDay, utcDay } from '@/features/refunds/refunds-logic'

export type Observation = { price: number; observed_at: string } // price in kuruş

export type Point = {
  day: string // UTC day
  kurus: number
  microUsd: number // micro-USDC, the same unit as payouts
}

/** One price per UTC day: the last read of that day. Oldest first. */
export function dailyPrices(observations: Observation[]): { day: string; kurus: number }[] {
  const byDay = new Map<string, { at: number; kurus: number }>()
  for (const o of observations) {
    const day = utcDay(o.observed_at)
    const at = Date.parse(o.observed_at)
    const seen = byDay.get(day)
    if (!seen || at >= seen.at) byDay.set(day, { at, kurus: o.price })
  }
  return [...byDay.entries()].sort(([a], [b]) => (a < b ? -1 : 1)).map(([day, v]) => ({ day, kurus: v.kurus }))
}

/** kuruş → micro-USDC at a kuruş-per-USDC rate, rounded down (the payout formula, §1). */
export function kurusToMicroUsd(kurus: number, kurusPerUsdc: number): number {
  return Math.floor((kurus * 1_000_000) / kurusPerUsdc)
}

/** Each day's price in lira and in USDC at that day's rate. Days before the first rate are left out. */
export function series(observations: Observation[], history: RateDay[]): Point[] {
  const points: Point[] = []
  for (const { day, kurus } of dailyPrices(observations)) {
    const rate = rateOnDay(history, day)
    if (rate !== null) points.push({ day, kurus, microUsd: kurusToMicroUsd(kurus, rate) })
  }
  return points
}

/** Percent change from the first to the last point, one decimal. */
export function percentChange(from: number, to: number): number {
  if (from === 0) return 0
  return Math.round(((to - from) / from) * 1000) / 10
}

export type Verdict =
  /** Up in lira, not up in dollars: the lira fell, the price didn't really rise. */
  | 'lira_fell'
  /** Down in both, or down in dollars more than in lira: a real drop. */
  | 'real_drop'
  /** Up in both: a real rise. */
  | 'real_rise'
  /** Flat in lira, down in dollars, etc.: nothing worth saying. */
  | 'flat'

export type Summary = {
  first: Point
  last: Point
  tryChange: number
  usdChange: number
  verdict: Verdict
}

/** Compare the first and last day. Null with fewer than two days of data. */
export function summarize(points: Point[]): Summary | null {
  if (points.length < 2) return null
  const first = points[0]
  const last = points[points.length - 1]
  const tryChange = percentChange(first.kurus, last.kurus)
  const usdChange = percentChange(first.microUsd, last.microUsd)
  let verdict: Verdict = 'flat'
  if (tryChange > 0 && usdChange <= 0) verdict = 'lira_fell'
  else if (tryChange > 0 && usdChange > 0) verdict = 'real_rise'
  else if (tryChange < 0) verdict = 'real_drop'
  return { first, last, tryChange, usdChange, verdict }
}

/** How many days of rate history cover the first observation, within market's 1–365. */
export function daysToCover(observations: Observation[], now: Date): number {
  if (observations.length === 0) return 1
  const oldest = Math.min(...observations.map((o) => Date.parse(utcDay(o.observed_at))))
  const days = Math.floor((Date.parse(utcDay(now)) - oldest) / 86_400_000) + 1
  return Math.min(365, Math.max(1, days))
}

/**
 * Both lines as an index that starts at 100, so lira and dollars share one axis and the gap between
 * them is the lira's fall. Returns the y values per point.
 */
export function indexed(points: Point[]): { tryIndex: number[]; usdIndex: number[] } {
  if (points.length === 0) return { tryIndex: [], usdIndex: [] }
  const t0 = points[0].kurus
  const u0 = points[0].microUsd
  return {
    tryIndex: points.map((p) => (t0 ? (p.kurus / t0) * 100 : 100)),
    usdIndex: points.map((p) => (u0 ? (p.microUsd / u0) * 100 : 100)),
  }
}

/** "+4,2%", "−1,0%", "0,0%" */
export function formatPercent(p: number): string {
  const abs = Math.abs(p).toFixed(1).replace('.', ',')
  if (p > 0) return `+${abs}%`
  if (p < 0) return `−${abs}%`
  return `${abs}%`
}

/** micro-USDC → "$17,62" (two places, rounded down). */
export function formatUsd(microUsd: number): string {
  const cents = Math.floor(microUsd / 10_000)
  const whole = Math.floor(cents / 100)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, '.')
  return `$${whole},${String(cents % 100).padStart(2, '0')}`
}

export const PROTECTION_DAYS = 30

/** Days left in a 30-day protection window and the remaining bar fraction (0–1). */
export function protectionProgress(expiresAt: string, now: Date = new Date()): { daysLeft: number; ratio: number } {
  const msLeft = Date.parse(expiresAt) - now.getTime()
  if (!Number.isFinite(msLeft) || msLeft <= 0) return { daysLeft: 0, ratio: 0 }
  const daysLeft = Math.min(PROTECTION_DAYS, Math.ceil(msLeft / 86_400_000))
  return { daysLeft, ratio: daysLeft / PROTECTION_DAYS }
}

/** One row of the public `watched_products` view (§15): a real-store product's first and last price. */
export type Watched = {
  id: string
  store: string
  title: string | null
  url: string
  first_at: string
  first_price: number // kuruş
  last_at: string
  last_price: number // kuruş
}

export type WatchedSummary = Summary & { product: Watched }

/**
 * Each watched product's change in lira and in dollars between its two reads, using that day's
 * USDC/TRY rate. Products whose first day has no rate are left out. Biggest lira rise first, since
 * that's where the lira story shows.
 */
export function watchedSummaries(rows: Watched[], history: RateDay[]): WatchedSummary[] {
  const out: WatchedSummary[] = []
  for (const row of rows) {
    const s = summarize(
      series(
        [
          { price: Number(row.first_price), observed_at: row.first_at },
          { price: Number(row.last_price), observed_at: row.last_at },
        ],
        history,
      ),
    )
    if (s) out.push({ ...s, product: row })
  }
  return out.sort((a, b) => b.tryChange - a.tryChange)
}
