import { describe, expect, it } from 'vitest'
import {
  parseSeenRefundIds,
  payoutTlKurus,
  reconcileSeenRefunds,
  seenRefundsStorageKey,
} from './payout-celebration-logic'
import type { Market, Payout } from './refunds-logic'

const p1: Payout = {
  policyId: 'pol-1',
  amountUsdc: 10_000_000,
  createdAt: '2026-12-01T10:00:00Z',
  tx: 'sig-1',
  title: 'Kablosuz Kulaklık',
  store: 'demo',
}

const p2: Payout = {
  policyId: 'pol-2',
  amountUsdc: 5_000_000,
  createdAt: '2026-12-08T10:00:00Z',
  tx: 'sig-2',
  title: 'Akıllı Saat',
  store: 'vatan',
}

const market: Market = {
  kurus_per_usdc: 5100,
  at: '2026-12-08T12:00:00Z',
  history: [{ day: '2026-12-08', kurus_per_usdc: 5100 }],
  attribution: { text: 'Data provided by CoinGecko', url: 'https://www.coingecko.com' },
}

describe('payout-celebration-logic', () => {
  it('scopes storage key per user and parses stored refund IDs safely', () => {
    expect(seenRefundsStorageKey('u1')).toContain('u1')
    expect(parseSeenRefundIds(null)).toBeNull()
    expect(parseSeenRefundIds(undefined)).toBeNull()
    expect(parseSeenRefundIds('not-json')).toBeNull()
    expect(parseSeenRefundIds('{}')).toBeNull()
    expect(parseSeenRefundIds('[]')).toEqual([])
    expect(parseSeenRefundIds('["pol-1", 42, "", "pol-2"]')).toEqual(['pol-1', 'pol-2'])
  })

  it('marks pre-existing refunds as seen on first install without celebrating them', () => {
    const res = reconcileSeenRefunds({ payouts: [p1, p2], storedIds: null })
    expect(res.toCelebrate).toEqual([])
    expect(res.nextSeenIds).toEqual(['pol-1', 'pol-2'])
  })

  it('celebrates a pushed refund even if it arrives before initial seeding completes', () => {
    const res = reconcileSeenRefunds({
      payouts: [p2, p1],
      storedIds: null,
      pushedPolicyIds: new Set(['pol-2']),
    })
    expect(res.toCelebrate).toEqual([p2])
    expect(res.nextSeenIds).toEqual(['pol-2', 'pol-1'])
  })

  it('celebrates only unseen refunds after initialization', () => {
    const first = reconcileSeenRefunds({ payouts: [p2, p1], storedIds: ['pol-1'] })
    expect(first.toCelebrate).toEqual([p2])
    expect(first.nextSeenIds).toEqual(['pol-1', 'pol-2'])

    const second = reconcileSeenRefunds({ payouts: [p2, p1], storedIds: first.nextSeenIds })
    expect(second.toCelebrate).toEqual([])
    expect(second.nextSeenIds).toEqual(['pol-1', 'pol-2'])
  })

  it('computes TL amount in kuruş from market rate and returns null without market', () => {
    expect(payoutTlKurus(p1, market)).toBe(51_000)
    expect(payoutTlKurus(p1, null)).toBeNull()
    expect(payoutTlKurus(p1, undefined)).toBeNull()
  })
})
