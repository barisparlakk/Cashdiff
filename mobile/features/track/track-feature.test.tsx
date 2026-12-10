import { fireEvent } from '@testing-library/react-native'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { TrackFeature } from '@/features/track/track-feature'
import { POLL_LIMIT_MS } from '@/features/track/use-track-request'
import { renderWithProviders } from '@/test/test-utils'

const state = vi.hoisted(() => ({ session: null as { access_token: string } | null | undefined }))
const router = vi.hoisted(() => ({ replace: vi.fn(), push: vi.fn() }))
const notice = vi.hoisted(() => vi.fn(async (_title: string | null) => {}))
const clipboard = vi.hoisted(() => ({ readFromClipboard: vi.fn(async () => '') }))

vi.mock('@/utils/supabase', () => ({
  SUPABASE_URL: 'https://p.supabase.co',
  SUPABASE_ANON_KEY: 'anon',
  useSession: () => state.session,
}))
vi.mock('expo-router', () => ({ useRouter: () => router }))
vi.mock('@/features/track/tracking-notice', () => ({ notifyTrackingStarted: notice }))
vi.mock('@/utils/clipboard', () => clipboard)

const DEMO = 'Şuna bak https://cashdiff-demo-store.vercel.app/p/kulaklik'

describe('TrackFeature', () => {
  let rows: { status: string; reason: string | null; observed_price: number | null; policies?: unknown }[]
  const fetchMock = vi.fn(async (url: string, _init?: RequestInit) => {
    if (url.endsWith('/functions/v1/create-policy')) {
      return new Response(JSON.stringify({ request_id: 'req-1', status: 'pending' }), { status: 202 })
    }
    return new Response(JSON.stringify([{ id: 'req-1', ...rows.shift() }]), { status: 200 })
  })

  beforeEach(() => {
    state.session = { access_token: 'user-token' }
    rows = [
      { status: 'pending', reason: null, observed_price: null },
      { status: 'accepted', reason: null, observed_price: 1_299_990, policies: { products: { title: 'Kulaklık' } } },
    ]
    vi.stubGlobal('fetch', fetchMock)
    fetchMock.mockClear()
    notice.mockClear()
    clipboard.readFromClipboard.mockReset()
    clipboard.readFromClipboard.mockResolvedValue('')
  })
  afterEach(() => vi.unstubAllGlobals())

  it('asks a signed-out user to sign in first', async () => {
    state.session = null
    const screen = await renderWithProviders(<TrackFeature sharedText={DEMO} />)
    expect(screen.getByText(/Ayarlar’dan giriş yap/)).toBeTruthy()
    await fireEvent.press(screen.getByText(/^ayarlara git$/i))
    expect(router.push).toHaveBeenCalledWith({ pathname: '/settings', params: { returnToPurchase: '1' } })
    expect(router.replace).not.toHaveBeenCalled()
  })

  it('pastes a supported link from the clipboard and advances to step 2', async () => {
    clipboard.readFromClipboard.mockResolvedValue(DEMO)
    const screen = await renderWithProviders(<TrackFeature />)
    expect(screen.getByText('1 Link')).toBeTruthy()
    await fireEvent.press(screen.getByRole('button', { name: 'Panodan yapıştır' }))
    expect(await screen.findByText('CashDiff Demo Store')).toBeTruthy()
    expect(screen.getByLabelText('Ödediğin fiyat (₺)')).toBeTruthy()
  })

  it('says a Trendyol link isn’t supported yet and shows no form', async () => {
    const screen = await renderWithProviders(<TrackFeature sharedText="https://www.trendyol.com/x-p-1" />)
    expect(screen.getByText(/Trendyol henüz desteklenmiyor/)).toBeTruthy()
    expect(screen.queryByText(/^koru$/i)).toBeNull()
  })

  it('checks the price before sending', async () => {
    const screen = await renderWithProviders(<TrackFeature sharedText={DEMO} />)
    await fireEvent.changeText(screen.getByLabelText('Ödediğin fiyat (₺)'), 'abc')
    await fireEvent.changeText(screen.getByLabelText('Sipariş numarası'), 'CD-1')
    await fireEvent.press(screen.getByText(/^koru$/i))
    expect(screen.getByText(/12\.999,90 gibi yaz/)).toBeTruthy()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('sends a shared demo-store product and follows the request until it is protected', async () => {
    const screen = await renderWithProviders(<TrackFeature sharedText={DEMO} />)
    expect(screen.getByText('CashDiff Demo Store')).toBeTruthy()
    await fireEvent.changeText(screen.getByLabelText('Ödediğin fiyat (₺)'), '12.999,90')
    await fireEvent.changeText(screen.getByLabelText('Sipariş numarası'), 'CD-1042')
    await fireEvent.press(screen.getByText(/^koru$/i))

    expect(await screen.findByText('Fiyat kontrol ediliyor…')).toBeTruthy()
    const body = JSON.parse(String(fetchMock.mock.calls[0][1]?.body))
    expect(body).toMatchObject({
      product_url: 'https://cashdiff-demo-store.vercel.app/p/kulaklik',
      order_ref: 'CD-1042',
      purchase_price: 1_299_990,
      currency: 'TRY',
    })

    // The first read says pending; the next poll (3 s later) says accepted.
    expect(await screen.findByText('Korunuyor', {}, { timeout: 5_000 })).toBeTruthy()
    expect(screen.getByText(/12\.999,90 ₺ altına düşerse/)).toBeTruthy()
    // The "tracking started" notice, once, with the product's name.
    expect(notice).toHaveBeenCalledTimes(1)
    expect(notice).toHaveBeenCalledWith('Kulaklık')
  }, 10_000)

  it('never says tracking started for a rejected request and lets the user start another purchase', async () => {
    rows = [{ status: 'rejected', reason: 'price_mismatch', observed_price: 1_500_000 }]
    const screen = await renderWithProviders(<TrackFeature sharedText={DEMO} />)
    await fireEvent.changeText(screen.getByLabelText('Ödediğin fiyat (₺)'), '12.999,90')
    await fireEvent.changeText(screen.getByLabelText('Sipariş numarası'), 'CD-1042')
    await fireEvent.press(screen.getByText(/^koru$/i))
    expect(await screen.findByText('Korunamadı')).toBeTruthy()
    expect(screen.getByText('Sayfada görünen fiyat: 15.000,00 ₺')).toBeTruthy()
    expect(notice).not.toHaveBeenCalled()

    await fireEvent.press(screen.getByRole('button', { name: 'Başka bir alışveriş' }))
    expect(screen.getByLabelText('Ürün linki').props.value).toBe('')
  })

  it('stops polling after 2 minutes and lets the user check again', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    try {
      const pending = { status: 'pending', reason: null, observed_price: null }
      rows = Array.from({ length: 100 }, () => ({ ...pending }))
      const screen = await renderWithProviders(<TrackFeature sharedText={DEMO} />)
      await fireEvent.changeText(screen.getByLabelText('Ödediğin fiyat (₺)'), '12.999,90')
      await fireEvent.changeText(screen.getByLabelText('Sipariş numarası'), 'CD-1042')
      await fireEvent.press(screen.getByText(/^koru$/i))
      expect(await screen.findByText('Fiyat kontrol ediliyor…')).toBeTruthy()

      await vi.advanceTimersByTimeAsync(POLL_LIMIT_MS)
      expect(await screen.findByText('Hâlâ kontrol ediliyor')).toBeTruthy()
      const reads = fetchMock.mock.calls.length
      await vi.advanceTimersByTimeAsync(30_000)
      expect(fetchMock.mock.calls.length).toBe(reads)

      rows = [{ status: 'accepted', reason: null, observed_price: 1_299_990 }]
      await fireEvent.press(screen.getByText(/^tekrar kontrol et$/i))
      expect(await screen.findByText('Korunuyor')).toBeTruthy()
    } finally {
      vi.useRealTimers()
    }
  }, 10_000)
})

describe('TrackFeature from the demo store’s order page', () => {
  it('arrives with the product summary, order number, and price filled in', async () => {
    state.session = { access_token: 'user-token' }
    const screen = await renderWithProviders(
      <TrackFeature sharedText={DEMO} initialOrder="CD-1042" initialPriceKurus="1299990" />,
    )
    expect(screen.getByText('Ürün özeti')).toBeTruthy()
    expect(screen.getByText('kulaklik')).toBeTruthy()
    expect(screen.getByText('Sipariş bilgileri dolduruldu')).toBeTruthy()
    expect(screen.getByLabelText('Sipariş numarası').props.value).toBe('CD-1042')
    expect(screen.getByLabelText('Ödediğin fiyat (₺)').props.value).toBe('12.999,90')
  })
})
