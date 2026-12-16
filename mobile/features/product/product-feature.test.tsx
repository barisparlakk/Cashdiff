import { fireEvent } from '@testing-library/react-native'
import { Linking } from 'react-native'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ProductFeature } from '@/features/product/product-feature'
import { DEMO_STORE_URL, PurchasesFeature } from '@/features/product/purchases-feature'
import type { Purchase } from '@/features/product/product-api'
import type { Observation, Watched } from '@/features/product/product-logic'
import type { Market } from '@/features/refunds/refunds-logic'
import { renderWithProviders } from '@/test/test-utils'

// The reads are mocked at the hook boundary; the logic, the copy and the components are real.
type Q<T> = { data?: T; isPending: boolean; isError: boolean; refetch: () => Promise<unknown> }
const ok = <T,>(data: T): Q<T> => ({ data, isPending: false, isError: false, refetch: vi.fn(async () => null) })
const failed = <T,>(): Q<T> => ({ isPending: false, isError: true, refetch: vi.fn(async () => null) })

const state = vi.hoisted(() => ({
  purchases: null as unknown as Q<Purchase[]>,
  purchase: null as unknown as Q<Purchase | null>,
  observations: null as unknown as Q<Observation[]>,
  market: null as unknown as Q<Market>,
  watched: null as unknown as Q<Watched[]>,
}))
const router = vi.hoisted(() => ({ push: vi.fn(), navigate: vi.fn() }))

vi.mock('@/features/product/use-product', () => ({
  usePurchases: () => state.purchases,
  usePurchase: () => state.purchase,
  useObservations: () => state.observations,
  useMarketFor: () => state.market,
  useWatched: () => ({ watched: state.watched, market: state.market }),
}))
vi.mock('@/features/refunds/use-refunds', () => ({
  useMarket: () => state.market,
}))
vi.mock('expo-router', () => ({ useRouter: () => router, useFocusEffect: () => {} }))
vi.mock('react-native-svg', () => ({
  default: () => null,
  Circle: () => null,
  Line: () => null,
  Path: () => null,
  Polyline: () => null,
  Rect: () => null,
}))

const purchase: Purchase = {
  policyId: 'pol-1',
  productId: 'prod-1',
  store: 'demo',
  title: 'Volt 20.000 mAh Hızlı Şarj Powerbank',
  url: 'https://demo.cashdiff.com/products/volt-20000-mah-powerbank',
  purchasePrice: 89_900,
  purchasedAt: '2026-12-07T16:30:00Z',
  expiresAt: '2027-01-06T16:30:00Z',
  status: 'paid',
  paidUsdc: 1_930_000,
}
// 400 TL at 40 TL/USDC = $10; a month later 450 TL at 45 TL/USDC = still $10.
const market: Market = {
  kurus_per_usdc: 4500,
  at: '2026-12-07T15:00:00Z',
  history: [
    { day: '2026-11-07', kurus_per_usdc: 4000 },
    { day: '2026-12-07', kurus_per_usdc: 4500 },
  ],
  attribution: { text: 'Data provided by CoinGecko', url: 'https://www.coingecko.com/en/coins/usd-coin' },
}
const observations: Observation[] = [
  { price: 40_000, observed_at: '2026-11-07T12:00:00Z' },
  { price: 45_000, observed_at: '2026-12-07T12:00:00Z' },
]

describe('ProductFeature', () => {
  beforeEach(() => {
    state.purchase = ok(purchase)
    state.observations = ok(observations)
    state.market = ok(market)
  })

  it('says the lira fell when the price rose only in lira, with the CoinGecko credit', async () => {
    const screen = await renderWithProviders(<ProductFeature policyId="pol-1" />)
    expect(screen.getByText('Volt 20.000 mAh Hızlı Şarj Powerbank')).toBeTruthy()
    expect(screen.getByText('Fiyat aslında artmadı, lira düştü.')).toBeTruthy()
    expect(screen.getByText('+12,5%')).toBeTruthy()
    expect(screen.getByText('0,0%')).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Data provided by CoinGecko' })).toBeTruthy()
  })

  it('waits for a second day of prices before drawing', async () => {
    state.observations = ok(observations.slice(0, 1))
    const screen = await renderWithProviders(<ProductFeature policyId="pol-1" />)
    expect(screen.getByText(/en az iki günlük fiyat/)).toBeTruthy()
  })

  it('shows the lira prices when the rate is down', async () => {
    state.market = failed()
    const screen = await renderWithProviders(<ProductFeature policyId="pol-1" />)
    expect(screen.getByText(/Kur verisi şu an alınamadı/)).toBeTruthy()
    expect(screen.getByText('450,00 ₺')).toBeTruthy()
    expect(screen.queryByText('Data provided by CoinGecko')).toBeNull()
  })

  it('says when the purchase isn’t the user’s', async () => {
    state.purchase = ok(null)
    const screen = await renderWithProviders(<ProductFeature policyId="other" />)
    expect(screen.getByText('Bu alışveriş bulunamadı.')).toBeTruthy()
  })
})

describe('PurchasesFeature', () => {
  beforeEach(() => {
    state.purchases = ok([purchase])
    state.market = ok(market)
    router.push.mockClear()
    router.navigate.mockClear()
  })

  it('shows the yellow saved hero in TRY with CoinGecko credit and opens the Product screen', async () => {
    const screen = await renderWithProviders(<PurchasesFeature userId="u1" />)
    expect(screen.getByText('Geri kazandığın')).toBeTruthy()
    // 1.93 USDC * 45 TL = 86,85 ₺
    expect(screen.getByText('86,85 ₺')).toBeTruthy()
    expect(screen.getByText('1,93 USDC · 1 iade · 0 ürün korunuyor')).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Data provided by CoinGecko' })).toBeTruthy()
    expect(screen.getByText('İade ödendi')).toBeTruthy()
    expect(screen.getByText('1,93 USDC iade')).toBeTruthy()
    expect(screen.getByText('06.01.2027 tarihine kadar')).toBeTruthy()
    await fireEvent.press(screen.getByText('Volt 20.000 mAh Hızlı Şarj Powerbank'))
    expect(router.push).toHaveBeenCalledWith({ pathname: '/product/[id]', params: { id: 'pol-1' } })
  })

  it('falls back to USDC on the hero card without CoinGecko credit when the rate is unavailable', async () => {
    state.market = failed()
    const activePurchase: Purchase = {
      ...purchase,
      policyId: 'pol-2',
      status: 'active',
      paidUsdc: null,
      expiresAt: new Date(Date.now() + 12 * 86_400_000).toISOString(),
    }
    state.purchases = ok([purchase, activePurchase])
    const screen = await renderWithProviders(<PurchasesFeature userId="u1" />)
    expect(screen.getByText('1,93 USDC')).toBeTruthy()
    expect(screen.getByText('1 iade · 1 ürün korunuyor')).toBeTruthy()
    expect(screen.getByText('12 gün kaldı')).toBeTruthy()
    expect(screen.queryByText('Data provided by CoinGecko')).toBeNull()
  })

  it('gives guest Home a concise intro, Protect and demo buttons, and wallet sign-in', async () => {
    state.watched = ok([])
    state.market = ok(market)
    const screen = await renderWithProviders(<PurchasesFeature userId={null} />)
    expect(screen.getByText('Fiyat düşerse farkı USDC olarak al')).toBeTruthy()
    expect(screen.getByText('Ürün linkini paylaş veya yapıştır.')).toBeTruthy()
    expect(screen.getByText('Fiyatı 30 gün izleriz.')).toBeTruthy()
    expect(screen.getByText('Düşerse fark test USDC olarak ödenir (en fazla 5).')).toBeTruthy()
    expect(screen.queryByText(/30 gün içinde fiyatı düşerse/)).toBeNull()
    expect(screen.queryByText(/Gerçek sipariş vermeden/)).toBeNull()
    expect(screen.queryByText(/Korunan alışverişlerini görmek için/)).toBeNull()
    expect(screen.getByRole('button', { name: 'Demo mağazadan al' })).toBeTruthy()
    expect(screen.getByText('Gerçek ödeme yok. Siparişten sonra “CashDiff uygulamasında koru”ya dokun.')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Alışverişi koru' })).toBeNull()

    await fireEvent.press(screen.getByRole('button', { name: 'Ürün linkiyle koru' }))
    expect(router.push).toHaveBeenCalledWith('/track')

    await fireEvent.press(screen.getByRole('button', { name: 'Cüzdanla giriş yap' }))
    expect(router.navigate).toHaveBeenCalledWith('/settings')
  })

  it('shows what CashDiff watches before sign-in, in lira and in dollars, with the CoinGecko credit', async () => {
    state.watched = ok([
      {
        id: 'w-1',
        store: 'vatan',
        title: 'Kulaklık',
        url: 'https://www.vatanbilgisayar.com/kulaklik.html',
        first_at: '2026-11-07T08:00:00Z',
        first_price: 400_000,
        last_at: '2026-12-07T08:00:00Z',
        last_price: 450_000,
      },
    ])
    state.market = ok(market)
    const screen = await renderWithProviders(<PurchasesFeature userId={null} />)
    expect(screen.getByText('CashDiff’in izlediği fiyatlar')).toBeTruthy()
    expect(screen.getByText('Kulaklık')).toBeTruthy()
    expect(screen.getByText('Vatan Bilgisayar')).toBeTruthy()
    expect(screen.getByText('TL’de +12,5%')).toBeTruthy()
    expect(screen.getByText('Dolarda 0,0%')).toBeTruthy()
    expect(screen.getByText('Fiyat aslında artmadı, lira düştü.')).toBeTruthy()
    expect(screen.getByText('Data provided by CoinGecko')).toBeTruthy()
  })

  it('leaves the watched list out when the rates can’t be read', async () => {
    state.watched = ok([])
    state.market = failed()
    const screen = await renderWithProviders(<PurchasesFeature userId={null} />)
    expect(screen.queryByText('CashDiff’in izlediği fiyatlar')).toBeNull()
    expect(screen.getByRole('button', { name: 'Ürün linkiyle koru' })).toBeTruthy()
  })

  it('puts the demo store first, then the hint, then the manual link on guest and empty Home', async () => {
    const open = vi.spyOn(Linking, 'openURL').mockResolvedValue(undefined)
    state.watched = ok([])
    state.market = ok(market)
    state.purchases = ok([])
    for (const userId of [null, 'u1']) {
      open.mockClear()
      const screen = await renderWithProviders(<PurchasesFeature userId={userId} />)
      const names = screen
        .getAllByRole('button')
        .map((b) => b.props.accessibilityLabel as string)
        .filter((n) => n === 'Demo mağazadan al' || n === 'Ürün linkiyle koru')
      expect(names).toEqual(['Demo mağazadan al', 'Ürün linkiyle koru'])
      expect(screen.getByText(/Gerçek ödeme yok\. Siparişten sonra/)).toBeTruthy()
      await fireEvent.press(screen.getByRole('button', { name: 'Demo mağazadan al' }))
      expect(open).toHaveBeenCalledWith(DEMO_STORE_URL)
      expect(DEMO_STORE_URL).toBe('https://demo.cashdiff.com/?aff=cashdiff')
    }
    open.mockRestore()
  })

  it('keeps the demo store first for a signed-in account too: populated, loading and failed', async () => {
    const open = vi.spyOn(Linking, 'openURL').mockResolvedValue(undefined)
    const states = {
      populated: ok([purchase]),
      loading: { isPending: true, isError: false, refetch: vi.fn(async () => null) },
      failed: failed<Purchase[]>(),
    }
    for (const [name, purchases] of Object.entries(states)) {
      open.mockClear()
      state.purchases = purchases as Q<Purchase[]>
      const screen = await renderWithProviders(<PurchasesFeature userId="u1" />)
      const names = screen
        .getAllByRole('button')
        .map((b) => b.props.accessibilityLabel as string)
        .filter((n) => n === 'Demo mağazadan al' || n === 'Alışverişi koru')
      expect(names, name).toEqual(['Demo mağazadan al', 'Alışverişi koru'])
      expect(screen.getByText(/Demo siparişini tamamla/), name).toBeTruthy()
      await fireEvent.press(screen.getByRole('button', { name: 'Demo mağazadan al' }))
      expect(open).toHaveBeenCalledWith(DEMO_STORE_URL)
      await fireEvent.press(screen.getByRole('button', { name: 'Alışverişi koru' }))
      expect(router.push).toHaveBeenLastCalledWith('/track')
    }
    open.mockRestore()
  })

  it('shows clear loading and retryable error states for signed-in purchases', async () => {
    state.purchases = { isPending: true, isError: false, refetch: vi.fn(async () => null) }
    let screen = await renderWithProviders(<PurchasesFeature userId="u1" />)
    expect(screen.getByText('Alışverişlerin yükleniyor…')).toBeTruthy()

    const refetch = vi.fn(async () => null)
    state.purchases = { isPending: false, isError: true, refetch }
    screen = await renderWithProviders(<PurchasesFeature userId="u1" />)
    expect(screen.getByText(/Alışverişler okunamadı/)).toBeTruthy()
    await fireEvent.press(screen.getByRole('button', { name: 'Tekrar dene' }))
    expect(refetch).toHaveBeenCalledTimes(1)
  })
})
