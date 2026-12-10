import { describe, expect, it } from 'vitest'
import {
  dailyPrices,
  daysToCover,
  formatPercent,
  formatUsd,
  indexed,
  kurusToMicroUsd,
  percentChange,
  protectionProgress,
  series,
  summarize,
  Watched,
  watchedSummaries,
} from './product-logic'

const history = [
  { day: '2026-11-01', kurus_per_usdc: 4000 },
  { day: '2026-11-15', kurus_per_usdc: 4500 },
  { day: '2026-12-01', kurus_per_usdc: 5000 },
]

describe('dailyPrices', () => {
  it('keeps the last read of each UTC day, oldest first', () => {
    expect(
      dailyPrices([
        { price: 300, observed_at: '2026-12-02T10:00:00Z' },
        { price: 100, observed_at: '2026-12-01T08:00:00Z' },
        { price: 200, observed_at: '2026-12-01T20:00:00Z' },
        // 01:30 in Turkey on Dec 3 is still Dec 2 in UTC.
        { price: 400, observed_at: '2026-12-02T22:30:00Z' },
      ]),
    ).toEqual([
      { day: '2026-12-01', kurus: 200 },
      { day: '2026-12-02', kurus: 400 },
    ])
  })
})

describe('kurusToMicroUsd', () => {
  it('uses the payout formula and rounds down', () => {
    expect(kurusToMicroUsd(89_900, 5000)).toBe(17_980_000) // 899 TL at 50 TL = 17,98 USDC
    expect(kurusToMicroUsd(1, 3)).toBe(333_333)
  })
})

describe('series', () => {
  it('prices each day in USDC at that day’s rate, or the nearest earlier one', () => {
    expect(
      series(
        [
          { price: 400_000, observed_at: '2026-11-01T12:00:00Z' },
          { price: 450_000, observed_at: '2026-11-20T12:00:00Z' },
        ],
        history,
      ),
    ).toEqual([
      { day: '2026-11-01', kurus: 400_000, microUsd: 100_000_000 },
      { day: '2026-11-20', kurus: 450_000, microUsd: 100_000_000 },
    ])
  })
  it('leaves out days before the first rate', () => {
    expect(series([{ price: 100, observed_at: '2026-10-01T00:00:00Z' }], history)).toEqual([])
  })
})

describe('summarize', () => {
  const p = (kurus: number, microUsd: number, day = 'd') => ({ day, kurus, microUsd })
  it('says the lira fell when the lira price rose but the dollar price didn’t', () => {
    const s = summarize([p(400_000, 100_000_000), p(450_000, 100_000_000)])
    expect(s).toMatchObject({ tryChange: 12.5, usdChange: 0, verdict: 'lira_fell' })
  })
  it('calls a fall in lira a real drop', () => {
    expect(summarize([p(100, 100), p(90, 80)])?.verdict).toBe('real_drop')
  })
  it('calls a rise in both a real rise', () => {
    expect(summarize([p(100, 100), p(130, 110)])?.verdict).toBe('real_rise')
  })
  it('is flat when the lira price didn’t move', () => {
    expect(summarize([p(100, 100), p(100, 95)])?.verdict).toBe('flat')
  })
  it('needs two days', () => {
    expect(summarize([p(100, 100)])).toBeNull()
  })
})

describe('indexed', () => {
  it('starts both lines at 100', () => {
    expect(
      indexed([
        { day: 'a', kurus: 200, microUsd: 50 },
        { day: 'b', kurus: 300, microUsd: 40 },
      ]),
    ).toEqual({
      tryIndex: [100, 150],
      usdIndex: [100, 80],
    })
  })
})

describe('daysToCover', () => {
  it('covers the first read, within 1–365', () => {
    const now = new Date('2026-12-07T12:00:00Z')
    expect(daysToCover([{ price: 1, observed_at: '2026-12-01T23:00:00Z' }], now)).toBe(7)
    expect(daysToCover([], now)).toBe(1)
    expect(daysToCover([{ price: 1, observed_at: '2024-01-01T00:00:00Z' }], now)).toBe(365)
  })
})

describe('formatting', () => {
  it('formats percents and dollars the Turkish way', () => {
    expect(percentChange(400, 450)).toBe(12.5)
    expect(formatPercent(12.5)).toBe('+12,5%')
    expect(formatPercent(-1)).toBe('−1,0%')
    expect(formatPercent(0)).toBe('0,0%')
    expect(formatUsd(17_980_000)).toBe('$17,98')
    expect(formatUsd(1_234_567_000)).toBe('$1.234,56')
  })
})

describe('watchedSummaries', () => {
  const history = [
    { day: '2026-11-10', kurus_per_usdc: 4000 },
    { day: '2026-12-09', kurus_per_usdc: 4400 },
  ]
  const row = (id: string, first: number, last: number, firstAt = '2026-11-10T08:00:00Z') => ({
    id,
    store: 'vatan',
    title: id,
    url: `https://www.vatanbilgisayar.com/${id}`,
    first_at: firstAt,
    first_price: first,
    last_at: '2026-12-09T08:00:00Z',
    last_price: last,
  })

  it('compares the change in lira with the change in dollars, biggest lira rise first', () => {
    const out = watchedSummaries([row('flat', 100_000, 100_000), row('lira', 100_000, 110_000)], history)
    expect(out.map((s) => s.product.id)).toEqual(['lira', 'flat'])
    // +10% in lira while the lira fell 10%: the same in dollars.
    expect(out[0]).toMatchObject({ tryChange: 10, usdChange: 0, verdict: 'lira_fell' })
  })

  it('leaves out a product whose first day has no rate', () => {
    expect(watchedSummaries([row('old', 100_000, 90_000, '2026-10-01T08:00:00Z')], history)).toEqual([])
  })

  it('accepts prices that arrive as strings (bigint columns)', () => {
    const r = { ...row('s', 0, 0), first_price: '100000', last_price: '90000' } as unknown as Watched
    expect(watchedSummaries([r], history)[0].verdict).toBe('real_drop')
  })
})

describe('protectionProgress', () => {
  it('computes days left out of 30 and clamps past/future bounds', () => {
    const now = new Date('2026-12-10T12:00:00Z')
    expect(protectionProgress('2026-12-25T12:00:00Z', now)).toEqual({ daysLeft: 15, ratio: 0.5 })
    expect(protectionProgress('2027-02-01T12:00:00Z', now)).toEqual({ daysLeft: 30, ratio: 1 })
    expect(protectionProgress('2026-12-01T12:00:00Z', now)).toEqual({ daysLeft: 0, ratio: 0 })
  })
})
