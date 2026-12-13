import { describe, expect, it, vi } from 'vitest'

vi.mock('expo-notifications', () => ({}))
const { noticeBody } = await import('@/features/track/tracking-notice')

describe('noticeBody', () => {
  it('names the product, or falls back when the name is missing', () => {
    expect(noticeBody('Kulaklık')).toBe(
      'Kulaklık: Fiyatı 30 gün izleriz. Fiyat düşüp 24 saat düşük kalırsa farkı geri alırsın. Demoda bu süre 20 saniye.',
    )
    expect(noticeBody(null)).toMatch(/^Alışverişin: Fiyatı 30 gün izleriz/)
    expect(noticeBody('   ')).toMatch(/^Alışverişin: Fiyatı 30 gün izleriz/)
  })

  it('never promises a payout within 20 seconds', () => {
    expect(noticeBody('Kulaklık')).not.toMatch(/20 saniye içinde|hemen öde/i)
  })
})
