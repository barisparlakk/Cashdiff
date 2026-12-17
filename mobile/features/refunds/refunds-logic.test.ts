import { describe, expect, it } from 'vitest'
import { formatKurus } from '@/features/track/track-url'
import {
  daysNeeded,
  formatDiff,
  formatUsdc,
  Market,
  rateOnDay,
  sumTokenAmounts,
  totals,
  usdcToKurus,
  utcDay,
  worth,
} from './refunds-logic'

const market: Market = {
  kurus_per_usdc: 5100,
  at: '2026-12-07T15:00:00.000Z',
  history: [
    { day: '2026-12-01', kurus_per_usdc: 5000 },
    { day: '2026-12-02', kurus_per_usdc: 5020 },
    { day: '2026-12-04', kurus_per_usdc: 5050 },
    { day: '2026-12-07', kurus_per_usdc: 5100 },
  ],
  attribution: { text: 'Data provided by CoinGecko', url: 'https://www.coingecko.com/en/coins/usd-coin' },
}

describe('utcDay', () => {
  it('uses the UTC day, not the phone’s', () => {
    // 01:30 in Turkey (UTC+3) is still the previous day in UTC.
    expect(utcDay('2026-12-02T22:30:00.000Z')).toBe('2026-12-02')
    expect(utcDay('2026-12-02T22:30:00+00:00')).toBe('2026-12-02')
  })
})

describe('rateOnDay', () => {
  it('takes the exact day', () => {
    expect(rateOnDay(market.history, '2026-12-02')).toBe(5020)
  })
  it('falls back to the nearest earlier day', () => {
    expect(rateOnDay(market.history, '2026-12-03')).toBe(5020)
    expect(rateOnDay(market.history, '2026-12-06')).toBe(5050)
  })
  it('gives null before the first day', () => {
    expect(rateOnDay(market.history, '2026-11-30')).toBeNull()
    expect(rateOnDay([], '2026-12-01')).toBeNull()
  })
})

describe('usdcToKurus', () => {
  it('rounds down like the payout formula', () => {
    expect(usdcToKurus(1_000_000, 5100)).toBe(5100)
    expect(usdcToKurus(2_499_999, 5100)).toBe(12_749) // 12_749.99…
  })
})

describe('worth', () => {
  it('compares the day it was paid with today', () => {
    expect(worth({ amountUsdc: 10_000_000, createdAt: '2026-12-01T10:00:00Z' }, market)).toEqual({
      thenKurus: 50_000,
      nowKurus: 51_000,
      diffKurus: 1_000,
    })
  })
  it('can be negative when the lira gained', () => {
    const strong = { ...market, kurus_per_usdc: 4900 }
    expect(worth({ amountUsdc: 1_000_000, createdAt: '2026-12-01T10:00:00Z' }, strong).diffKurus).toBe(-100)
  })
  it('hides then when the day has no rate', () => {
    expect(worth({ amountUsdc: 1_000_000, createdAt: '2026-11-01T10:00:00Z' }, market)).toEqual({
      thenKurus: null,
      nowKurus: 5_100,
      diffKurus: null,
    })
  })
})

describe('totals', () => {
  const p = (amountUsdc: number, createdAt: string) => ({
    policyId: createdAt,
    amountUsdc,
    createdAt,
    tx: null,
    title: null,
    store: null,
  })
  it('sums USDC, now, then and the difference', () => {
    const r = totals([p(1_000_000, '2026-12-01T00:00:00Z'), p(2_000_000, '2026-12-04T00:00:00Z')], market)
    expect(r).toEqual({ usdc: 3_000_000, nowKurus: 15_300, thenKurus: 5_000 + 10_100, diffKurus: 200 })
  })
  it('leaves the lira figures out without market data', () => {
    expect(totals([p(1_000_000, '2026-12-01T00:00:00Z')], null)).toEqual({
      usdc: 1_000_000,
      nowKurus: null,
      thenKurus: null,
      diffKurus: null,
    })
  })
})

describe('daysNeeded', () => {
  const now = new Date('2026-12-07T12:00:00Z')
  it('covers the oldest payout, today included', () => {
    expect(daysNeeded([{ createdAt: '2026-12-01T23:00:00Z' }, { createdAt: '2026-12-06T00:00:00Z' }], now)).toBe(7)
    expect(daysNeeded([{ createdAt: '2026-12-07T01:00:00Z' }], now)).toBe(1)
  })
  it('stays within 1–365', () => {
    expect(daysNeeded([], now)).toBe(1)
    expect(daysNeeded([{ createdAt: '2024-01-01T00:00:00Z' }], now)).toBe(365)
  })
})

describe('formatting', () => {
  it('formats USDC the Turkish way', () => {
    expect(formatUsdc(12_500_000)).toBe('12,50 USDC')
    expect(formatUsdc(1_234_567_891)).toBe('1.234,56 USDC')
    expect(formatUsdc(0)).toBe('0,00 USDC')
  })
  it('signs a lira difference', () => {
    expect(formatDiff(120, formatKurus)).toBe('+1,20 ₺')
    expect(formatDiff(-40, formatKurus)).toBe('−0,40 ₺')
    expect(formatDiff(0, formatKurus)).toBe('0,00 ₺')
  })
})

describe('sumTokenAmounts', () => {
  const acct = (amount: string) => ({ account: { data: { parsed: { info: { tokenAmount: { amount } } } } } })
  it('adds every account and treats none as 0', () => {
    expect(sumTokenAmounts([acct('1500000'), acct('250000')])).toBe(1_750_000)
    expect(sumTokenAmounts([])).toBe(0)
  })
})
