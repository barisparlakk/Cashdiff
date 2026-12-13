import { describe, expect, it, vi } from 'vitest'

vi.mock('expo-notifications', () => ({}))
const { noticeBody } = await import('@/features/track/tracking-notice')

describe('noticeBody', () => {
  it('names the product, or falls back when the name is missing', () => {
    expect(noticeBody('Kulaklık')).toBe(
      'Kulaklık: Fiyatı 30 gün izleriz. Fiyat düşüp 24 saat düşük kalırsa farkı geri alırsın; alışveriş başına en fazla 5 test USDC.',
    )
    expect(noticeBody(null)).toMatch(/^Alışverişin: Fiyatı 30 gün izleriz/)
    expect(noticeBody('   ')).toMatch(/^Alışverişin: Fiyatı 30 gün izleriz/)
  })

  it('never promises a payout within 20 seconds', () => {
    expect(noticeBody('Kulaklık')).not.toMatch(/20 saniye|hemen öde/i)
  })

  it('carries the cap and stays short enough for a push', () => {
    const body = noticeBody('Kulaklık')
    expect(body).toContain('en fazla 5 test USDC')
    expect(body.length).toBeLessThanOrEqual(140)
  })
})
