import { describe, expect, it, vi } from 'vitest'

vi.mock('expo-notifications', () => ({}))
const { noticeBody } = await import('@/features/track/tracking-notice')

describe('noticeBody', () => {
  it('names the product, or falls back when the name is missing', () => {
    expect(noticeBody('Kulaklık')).toBe(
      'Kulaklık: 30 gün boyunca fiyatı izliyoruz. Düşerse farkı USDC olarak cüzdanına öderiz.',
    )
    expect(noticeBody(null)).toMatch(/^Alışverişin: 30 gün/)
    expect(noticeBody('   ')).toMatch(/^Alışverişin: 30 gün/)
  })
})
