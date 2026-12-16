import { fireEvent } from '@testing-library/react-native'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { RefundsFeature } from '@/features/refunds/refunds-feature'
import type { Market, Payout } from '@/features/refunds/refunds-logic'
import { renderWithProviders } from '@/test/test-utils'

// The three reads are mocked at the hook boundary; everything they feed is real.
type Q<T> = { data?: T; isPending: boolean; isError: boolean; refetch: () => Promise<unknown> }
const ok = <T,>(data: T): Q<T> => ({ data, isPending: false, isError: false, refetch: vi.fn(async () => null) })
const failed = <T,>(): Q<T> => ({ isPending: false, isError: true, refetch: vi.fn(async () => null) })

const state = vi.hoisted(() => ({
  payouts: null as unknown as Q<Payout[]>,
  market: null as unknown as Q<Market>,
  balance: null as unknown as Q<number>,
  saved: undefined as string | null | undefined,
  genesis: { holds: false } as { holds: boolean; memberNumber?: string },
}))
const router = vi.hoisted(() => ({ navigate: vi.fn() }))

vi.mock('@/features/refunds/use-refunds', () => ({
  usePayouts: () => state.payouts,
  useMarket: () => state.market,
  useUsdcBalance: () => state.balance,
}))
vi.mock('@/features/genesis/use-genesis', () => ({ useGenesis: () => ({ data: state.genesis }) }))
vi.mock('@/features/wallet/use-saved-wallet', () => ({ useSavedWallet: () => ({ saved: state.saved }) }))
vi.mock('expo-router', () => ({ useRouter: () => router, useFocusEffect: () => {} }))

const market: Market = {
  kurus_per_usdc: 5100,
  at: '2026-12-07T15:00:00.000Z',
  history: [
    { day: '2026-12-01', kurus_per_usdc: 5000 },
    { day: '2026-12-07', kurus_per_usdc: 5100 },
  ],
  attribution: { text: 'Data provided by CoinGecko', url: 'https://www.coingecko.com/en/coins/usd-coin' },
}
const payout: Payout = {
  policyId: 'p1',
  amountUsdc: 10_000_000,
  createdAt: '2026-12-01T10:00:00Z',
  tx: 'sig',
  title: 'Kablosuz Kulaklık',
  store: 'demo',
}

describe('RefundsFeature', () => {
  beforeEach(() => {
    state.payouts = ok([payout])
    state.market = ok(market)
    state.balance = ok(12_500_000)
    state.saved = '5k3MxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxSRPK'
    state.genesis = { holds: false }
    router.navigate.mockClear()
  })

  it('sends a signed-out user to Settings', async () => {
    const screen = await renderWithProviders(<RefundsFeature userId={null} />)
    await fireEvent.press(screen.getByRole('button', { name: 'Ayarlara git' }))
    expect(router.navigate).toHaveBeenCalledWith('/settings')
  })

  it('shows the balance, the refund and what it is worth now, with the CoinGecko credit', async () => {
    const screen = await renderWithProviders(<RefundsFeature userId="u1" />)
    expect(screen.getByText('12,50 USDC')).toBeTruthy()
    expect(screen.getByText('5k3M…SRPK')).toBeTruthy()
    expect(screen.getByText('Kablosuz Kulaklık')).toBeTruthy()
    // 10 USDC: 500,00 ₺ on Dec 1 (5000), 510,00 ₺ today (5100).
    expect(screen.getAllByText('500,00 ₺').length).toBeGreaterThan(0)
    expect(screen.getAllByText('510,00 ₺').length).toBeGreaterThan(0)
    expect(screen.getAllByText('USDC sayesinde 10,00 ₺ daha fazla').length).toBe(2) // total and row
    expect(screen.getByRole('link', { name: 'Data provided by CoinGecko' })).toBeTruthy()
  })

  it('says when keeping lira would have been better', async () => {
    state.market = ok({ ...market, kurus_per_usdc: 4900 })
    const screen = await renderWithProviders(<RefundsFeature userId="u1" />)
    expect(screen.getAllByText('Lira olarak tutmak 10,00 ₺ daha iyi olurdu').length).toBe(2)
  })

  it('still lists refunds when the rate is down, without the credit', async () => {
    state.market = failed()
    const screen = await renderWithProviders(<RefundsFeature userId="u1" />)
    expect(screen.getByText('Kablosuz Kulaklık')).toBeTruthy()
    expect(screen.getByText(/Kur verisi şu an alınamadı/)).toBeTruthy()
    expect(screen.queryByText('Data provided by CoinGecko')).toBeNull()
  })

  it('shows the empty state and asks for a wallet when none is linked', async () => {
    state.payouts = ok([])
    state.saved = null
    const screen = await renderWithProviders(<RefundsFeature userId="u1" />)
    expect(screen.getByText('Henüz iade yok.')).toBeTruthy()
    expect(screen.getByText(/Ödeme cüzdanı bağlı değil/)).toBeTruthy()
  })

  it('says so when the refunds can’t be read and offers retry', async () => {
    const refetch = vi.fn(async () => null)
    state.payouts = { isPending: false, isError: true, refetch }
    const screen = await renderWithProviders(<RefundsFeature userId="u1" />)
    expect(screen.getByText(/İadeler okunamadı/)).toBeTruthy()
    await fireEvent.press(screen.getByRole('button', { name: 'Tekrar dene' }))
    expect(refetch).toHaveBeenCalledTimes(1)
  })

  it('shows a clear loading message while refunds are loading', async () => {
    state.payouts = { isPending: true, isError: false, refetch: vi.fn(async () => null) }
    const screen = await renderWithProviders(<RefundsFeature userId="u1" />)
    expect(screen.getByText('İadelerin yükleniyor…')).toBeTruthy()
  })

  it('shows the Seeker Genesis badge for a holder’s wallet, and none otherwise', async () => {
    let screen = await renderWithProviders(<RefundsFeature userId="u1" />)
    expect(screen.queryByText(/Seeker Genesis/)).toBeNull()
    state.genesis = { holds: true, memberNumber: '77' }
    screen = await renderWithProviders(<RefundsFeature userId="u1" />)
    expect(screen.getByText('Seeker Genesis #77')).toBeTruthy()
  })
})
