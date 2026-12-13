import AsyncStorage from '@react-native-async-storage/async-storage'
import { act, cleanup, fireEvent, waitFor } from '@testing-library/react-native'
import { useEffect, useState } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { TrackFeature } from '@/features/track/track-feature'
import { POLL_LIMIT_MS } from '@/features/track/use-track-request'
import { renderWithProviders, TEST_ADDRESS } from '@/test/test-utils'

type TestSession = { access_token: string; user?: { id: string } } | null | undefined

const state = vi.hoisted(() => {
  const listeners = new Set<() => void>()
  return {
    session: null as TestSession,
    setSession(next: TestSession) {
      this.session = next
      listeners.forEach((fn) => fn())
    },
    subscribe(fn: () => void) {
      listeners.add(fn)
      return () => {
        listeners.delete(fn)
      }
    },
  }
})
const proof = vi.hoisted(() => ({
  waitForProof: vi.fn(async () => {}),
  result: {
    ok: true,
    proof: { address: '', message: 'www.cashdiff.com wants you to sign in…', signature: new Uint8Array(64).fill(7) },
  } as { ok: boolean; proof?: { address: string; message: string; signature: Uint8Array }; error?: string },
}))
const db = vi.hoisted(() => ({
  waitForSave: vi.fn(async () => {}),
  update: { data: [{ id: 'user-1' }] as unknown[] | null, error: null as { code?: string; message: string } | null },
}))
const router = vi.hoisted(() => ({ replace: vi.fn(), push: vi.fn() }))
const notice = vi.hoisted(() => vi.fn(async (_title: string | null) => {}))
const clipboard = vi.hoisted(() => ({ readFromClipboard: vi.fn(async () => '') }))
const signOut = vi.hoisted(() =>
  vi.fn(async () => {
    state.setSession(null)
  }),
)

vi.mock('@/utils/supabase', () => ({
  SUPABASE_URL: 'https://p.supabase.co',
  SUPABASE_ANON_KEY: 'anon',
  supabase: {
    auth: {
      signInWithWeb3: async () => {
        state.setSession({ access_token: 'wallet-token', user: { id: 'user-1' } })
        return { data: { user: { id: 'user-1' }, session: { access_token: 'wallet-token' } }, error: null }
      },
    },
    from: () => ({
      select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: { wallet_address: null }, error: null }) }) }),
      update: () => ({
        eq: () => ({
          select: async () => {
            await db.waitForSave()
            return db.update
          },
        }),
      }),
    }),
  },
  useSession: () => {
    const [session, setSession] = useState<TestSession>(() => state.session)
    useEffect(() => state.subscribe(() => setSession(state.session)), [])
    return session
  },
}))
vi.mock('@/features/wallet/use-wallet-proof', () => ({
  useWalletProof: () => async () => {
    await proof.waitForProof()
    return proof.result
  },
  proofErrorText: () => 'proof failed',
}))
vi.mock('@/features/push/push-feature', () => ({ signOutAndForgetPush: signOut }))
vi.mock('@/features/genesis/seeker-badge', () => ({ SeekerBadge: () => null }))
vi.mock('expo-router', () => ({ useRouter: () => router }))
vi.mock('expo-haptics', () => ({
  NotificationFeedbackType: { Success: 'success' },
  notificationAsync: vi.fn(async () => {}),
}))
vi.mock('expo-notifications', () => ({}))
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
    state.session = { access_token: 'user-token', user: { id: 'user-1' } }
    proof.result = {
      ok: true,
      proof: {
        address: TEST_ADDRESS,
        message: 'www.cashdiff.com wants you to sign in…',
        signature: new Uint8Array(64).fill(7),
      },
    }
    db.update = { data: [{ id: 'user-1' }], error: null }
    db.waitForSave.mockClear()
    proof.waitForProof.mockClear()
    rows = [
      { status: 'pending', reason: null, observed_price: null },
      { status: 'accepted', reason: null, observed_price: 1_299_990, policies: { products: { title: 'Kulaklık' } } },
    ]
    vi.stubGlobal('fetch', fetchMock)
    fetchMock.mockClear()
    router.push.mockClear()
    router.replace.mockClear()
    notice.mockClear()
    signOut.mockClear()
    clipboard.readFromClipboard.mockReset()
    clipboard.readFromClipboard.mockResolvedValue('')
  })
  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
  })

  it('lets a signed-out user fill link and details, sign in inline, and submit the same values', async () => {
    state.session = null
    rows = [
      { status: 'accepted', reason: null, observed_price: 1_299_990, policies: { products: { title: 'Kulaklık' } } },
    ]
    const screen = await renderWithProviders(<TrackFeature />)
    expect(screen.queryByText(/Ayarlar’dan giriş yap/)).toBeNull()
    expect(screen.queryByText(/^ayarlara git$/i)).toBeNull()

    await fireEvent.changeText(screen.getByLabelText('Ürün linki'), 'https://cashdiff-demo-store.vercel.app')
    await fireEvent.changeText(screen.getByLabelText('Ürün linki'), DEMO)
    await fireEvent.press(screen.getByText('Sipariş bilgilerine geç'))
    expect(await screen.findByText('CashDiff Demo Store')).toBeTruthy()
    await fireEvent.changeText(screen.getByLabelText('Ödediğin fiyat (₺)'), '12.999,90')
    await fireEvent.changeText(screen.getByLabelText('Sipariş numarası'), 'CD-1042')
    await fireEvent.press(screen.getByText(/^koru$/i))

    expect(router.push).not.toHaveBeenCalled()
    expect(router.replace).not.toHaveBeenCalled()
    expect(fetchMock).not.toHaveBeenCalled()
    expect(screen.getByText('Korumak için cüzdanınla giriş yap. İmza ücretsizdir.')).toBeTruthy()
    expect(screen.getByText('Phantom kullanıyorsan Ayarlar → Geliştirici Ayarları → Testnet modunu aç.')).toBeTruthy()

    await fireEvent.press(screen.getByText(/^cüzdanla giriş yap$/i))

    expect(await screen.findByText('Korunuyor')).toBeTruthy()
    expect(router.push).not.toHaveBeenCalled()
    expect(router.replace).not.toHaveBeenCalled()
    const [url, init] = fetchMock.mock.calls[0]
    expect(url).toMatch(/\/functions\/v1\/create-policy$/)
    expect((init?.headers as Record<string, string>).Authorization).toBe('Bearer wallet-token')
    expect(JSON.parse(String(init?.body))).toMatchObject({
      product_url: 'https://cashdiff-demo-store.vercel.app/p/kulaklik',
      order_ref: 'CD-1042',
      purchase_price: 1_299_990,
      currency: 'TRY',
    })
  })

  it('locks the form while the wallet is open, then submits the unchanged draft', async () => {
    state.session = null
    let finish!: () => void
    proof.waitForProof.mockReturnValueOnce(
      new Promise<void>((resolve) => {
        finish = resolve
      }),
    )
    const screen = await renderWithProviders(
      <TrackFeature sharedText={DEMO} initialOrder="CD-100" initialPriceKurus="1500" />,
    )
    await fireEvent.press(screen.getByText(/^koru$/i))
    await fireEvent.press(screen.getByText(/^cüzdanla giriş yap$/i))
    await vi.waitFor(() => expect(proof.waitForProof).toHaveBeenCalledOnce())
    // While the wallet is open: no second Koru, no link change, no edits.
    expect(screen.queryByText(/^koru$/i)).toBeNull()
    await fireEvent.press(screen.getByLabelText('Değiştir'))
    expect(screen.queryByLabelText('Ürün linki')).toBeNull()
    expect(screen.getByLabelText('Sipariş numarası').props.editable).toBe(false)
    await act(async () => finish())
    const creates = () => fetchMock.mock.calls.filter(([url]) => url.endsWith('/functions/v1/create-policy'))
    await vi.waitFor(() => expect(creates()).toHaveLength(1))
    expect(String(creates()[0][1]?.body)).toContain('CD-100')
  })

  it('keeps Koru hidden until the payout wallet is saved', async () => {
    state.session = null
    let finish!: () => void
    db.waitForSave.mockReturnValueOnce(
      new Promise<void>((resolve) => {
        finish = resolve
      }),
    )
    const screen = await renderWithProviders(
      <TrackFeature sharedText={DEMO} initialOrder="CD-100" initialPriceKurus="1500" />,
    )
    await fireEvent.press(screen.getByText(/^koru$/i))
    await fireEvent.press(screen.getByText(/^cüzdanla giriş yap$/i))
    await vi.waitFor(() => expect(db.waitForSave).toHaveBeenCalledOnce())
    // The session exists now, but the wallet isn't saved yet: nothing can be sent.
    expect(screen.queryByText(/^koru$/i)).toBeNull()
    expect(screen.getByLabelText('Sipariş numarası').props.editable).toBe(false)
    expect(fetchMock).not.toHaveBeenCalled()
    await act(async () => finish())
    await vi.waitFor(() =>
      expect(fetchMock.mock.calls.filter(([url]) => url.endsWith('/functions/v1/create-policy'))).toHaveLength(1),
    )
  })

  it('keeps entered details on step 2 when inline wallet sign-in fails', async () => {
    state.session = null
    proof.result = { ok: false, error: 'declined' }
    const screen = await renderWithProviders(<TrackFeature sharedText={DEMO} />)
    await fireEvent.changeText(screen.getByLabelText('Ödediğin fiyat (₺)'), '12.999,90')
    await fireEvent.changeText(screen.getByLabelText('Sipariş numarası'), 'CD-1042')
    await fireEvent.press(screen.getByText(/^koru$/i))

    await fireEvent.press(screen.getByText(/^cüzdanla giriş yap$/i))
    await waitFor(() => expect(screen.getByText('proof failed')).toBeTruthy())
    expect(fetchMock).not.toHaveBeenCalled()
    expect(screen.getByLabelText('Ödediğin fiyat (₺)').props.value).toBe('12.999,90')
    expect(screen.getByLabelText('Sipariş numarası').props.value).toBe('CD-1042')
  })

  it('keeps the order for the same link but drops it when a different product is pasted', async () => {
    const screen = await renderWithProviders(
      <TrackFeature sharedText={DEMO} initialOrder="CD-100" initialPriceKurus="1500" />,
    )
    await fireEvent.press(screen.getByLabelText('Değiştir'))
    await fireEvent.changeText(screen.getByLabelText('Ürün linki'), DEMO.trim().split(' ').pop()!)
    await fireEvent.press(screen.getByText('Sipariş bilgilerine geç'))
    expect(screen.getByDisplayValue('CD-100')).toBeTruthy()
    expect(screen.getByText('Sipariş bilgileri dolduruldu')).toBeTruthy()
    await fireEvent.press(screen.getByLabelText('Değiştir'))
    clipboard.readFromClipboard.mockResolvedValue(DEMO.replace('kulaklik', 'telefon'))
    await fireEvent.press(screen.getByRole('button', { name: 'Panodan yapıştır' }))
    expect(screen.getByLabelText('Sipariş numarası').props.value).toBe('')
    expect(screen.getByLabelText('Ödediğin fiyat (₺)').props.value).toBe('')
    expect(screen.queryByText('Sipariş bilgileri dolduruldu')).toBeNull()
  })

  it('drops a prefilled order when the signed-in shopper changes', async () => {
    const screen = await renderWithProviders(
      <TrackFeature sharedText={DEMO} initialOrder="CD-100" initialPriceKurus="1500" />,
    )
    expect(screen.getByDisplayValue('CD-100')).toBeTruthy()
    await act(() => state.setSession({ access_token: 'next-token', user: { id: 'next-user' } }))
    expect(screen.queryByDisplayValue('CD-100')).toBeNull()
    expect(screen.getByText('1 Link')).toBeTruthy()
    expect(fetchMock).not.toHaveBeenCalled()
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

    expect(await screen.findByText('Siparişin kontrol ediliyor')).toBeTruthy()
    expect(screen.getByText('Henüz koruma başlamadı.')).toBeTruthy()
    expect(screen.getByText('3 Durum')).toBeTruthy()
    expect(screen.queryByText('3 Tamam')).toBeNull()
    expect(screen.queryByText(/ekrandan çıkabilirsin/)).toBeNull()
    expect(screen.queryByText(/30 saniye/)).toBeNull()
    const body = JSON.parse(String(fetchMock.mock.calls[0][1]?.body))
    expect(body).toMatchObject({
      product_url: 'https://cashdiff-demo-store.vercel.app/p/kulaklik',
      order_ref: 'CD-1042',
      purchase_price: 1_299_990,
      currency: 'TRY',
    })

    // The first read says pending; the next poll (3 s later) says accepted.
    expect(await screen.findByText('Korunuyor', {}, { timeout: 5_000 })).toBeTruthy()
    expect(screen.getByText('3 Tamam')).toBeTruthy()
    expect(
      screen.getByText(
        'Fiyatı 30 gün izleriz. Fiyat düşüp 24 saat düşük kalırsa farkı geri alırsın; alışveriş başına en fazla 5 test USDC.',
      ),
    ).toBeTruthy()
    expect(screen.getByText('Demoda düşük fiyat en az 20 saniye arayla iki kontrolde görülmeli.')).toBeTruthy()
    expect(screen.getByText('Solana devnet · Gerçek para kullanılmaz.')).toBeTruthy()
    expect(screen.queryByText(/20 saniye içinde/)).toBeNull()
    // The "tracking started" notice, once, with the product's name.
    expect(notice).toHaveBeenCalledTimes(1)
    expect(notice).toHaveBeenCalledWith('Kulaklık')
  }, 10_000)

  it('offers the example refund after a demo-store order is protected, and opening it writes nothing', async () => {
    const setItem = vi.spyOn(AsyncStorage, 'setItem')
    const screen = await renderWithProviders(<TrackFeature sharedText={DEMO} />)
    await fireEvent.changeText(screen.getByLabelText('Ödediğin fiyat (₺)'), '12.999,90')
    await fireEvent.changeText(screen.getByLabelText('Sipariş numarası'), 'CD-1042')
    await fireEvent.press(screen.getByText(/^koru$/i))
    // Not while the order is still being checked.
    expect(await screen.findByText('Siparişin kontrol ediliyor')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Örnek iadeyi gör' })).toBeNull()
    expect(await screen.findByText('Korunuyor', {}, { timeout: 5_000 })).toBeTruthy()

    await fireEvent.press(screen.getByRole('button', { name: 'Örnek iadeyi gör' }))
    expect(screen.getByText('Bu bir önizleme. Cüzdanına ödeme yapılmadı.')).toBeTruthy()
    expect(screen.queryByText('Solana Explorer’da gör')).toBeNull()
    expect(setItem).not.toHaveBeenCalled()
    // Only the create call and the status reads went out: no claim, no history write.
    const paths = new Set(fetchMock.mock.calls.map(([url]) => new URL(url).pathname))
    expect([...paths].sort()).toEqual(['/functions/v1/create-policy', '/rest/v1/policy_requests'])

    await fireEvent.press(screen.getByRole('button', { name: 'Tamam' }))
    expect(screen.queryByText('Bu bir önizleme. Cüzdanına ödeme yapılmadı.')).toBeNull()
    setItem.mockRestore()
  }, 10_000)

  it('gives a store that isn’t the demo store no example refund', async () => {
    const screen = await renderWithProviders(
      <TrackFeature sharedText="https://www.vatanbilgisayar.com/apple-airpods.html" />,
    )
    await fireEvent.changeText(screen.getByLabelText('Ödediğin fiyat (₺)'), '12.999,90')
    await fireEvent.changeText(screen.getByLabelText('Sipariş numarası'), 'VT-1')
    await fireEvent.press(screen.getByText(/^koru$/i))
    expect(await screen.findByText('Korunuyor', {}, { timeout: 5_000 })).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Örnek iadeyi gör' })).toBeNull()
  }, 10_000)

  describe('when the link is edited while the request is still being sent', () => {
    /** The next create-policy call stays open until `release()`, like a slow network. */
    function delayCreate() {
      let release = () => {}
      const gate = new Promise<void>((resolve) => {
        release = resolve
      })
      fetchMock.mockImplementationOnce(async () => {
        await gate
        return new Response(JSON.stringify({ request_id: 'req-1', status: 'pending' }), { status: 202 })
      })
      return release
    }

    it('still offers the example refund for the demo-store order that was sent', async () => {
      const release = delayCreate()
      const screen = await renderWithProviders(<TrackFeature sharedText={DEMO} />)
      await fireEvent.changeText(screen.getByLabelText('Ödediğin fiyat (₺)'), '12.999,90')
      await fireEvent.changeText(screen.getByLabelText('Sipariş numarası'), 'CD-1042')
      await fireEvent.press(screen.getByText(/^koru$/i))
      await fireEvent.press(screen.getByText('Değiştir'))
      await fireEvent.changeText(
        screen.getByLabelText('Ürün linki'),
        'https://www.vatanbilgisayar.com/apple-airpods.html',
      )
      await act(async () => release())

      expect(await screen.findByText('Korunuyor', {}, { timeout: 5_000 })).toBeTruthy()
      expect(screen.getByRole('button', { name: 'Örnek iadeyi gör' })).toBeTruthy()
    }, 10_000)

    it('still gives a store that isn’t the demo store no example refund', async () => {
      const release = delayCreate()
      const screen = await renderWithProviders(
        <TrackFeature sharedText="https://www.vatanbilgisayar.com/apple-airpods.html" />,
      )
      await fireEvent.changeText(screen.getByLabelText('Ödediğin fiyat (₺)'), '12.999,90')
      await fireEvent.changeText(screen.getByLabelText('Sipariş numarası'), 'VT-1')
      await fireEvent.press(screen.getByText(/^koru$/i))
      await fireEvent.press(screen.getByText('Değiştir'))
      await fireEvent.changeText(
        screen.getByLabelText('Ürün linki'),
        'https://cashdiff-demo-store.vercel.app/p/kulaklik',
      )
      await act(async () => release())

      expect(await screen.findByText('Korunuyor', {}, { timeout: 5_000 })).toBeTruthy()
      expect(screen.queryByRole('button', { name: 'Örnek iadeyi gör' })).toBeNull()
    }, 10_000)
  })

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

  it('refreshes the status on demand while polling carries on', async () => {
    const pending = { status: 'pending', reason: null, observed_price: null }
    rows = [{ ...pending }, { ...pending }, { status: 'accepted', reason: null, observed_price: 1_299_990 }]
    const screen = await renderWithProviders(<TrackFeature sharedText={DEMO} />)
    await fireEvent.changeText(screen.getByLabelText('Ödediğin fiyat (₺)'), '12.999,90')
    await fireEvent.changeText(screen.getByLabelText('Sipariş numarası'), 'CD-1042')
    await fireEvent.press(screen.getByText(/^koru$/i))
    expect(await screen.findByText('Siparişin kontrol ediliyor')).toBeTruthy()

    const reads = () => fetchMock.mock.calls.filter(([url]) => !String(url).endsWith('/create-policy')).length
    const before = reads()
    await fireEvent.press(screen.getByRole('button', { name: 'Durumu yenile' }))
    await waitFor(() => expect(reads()).toBeGreaterThan(before))
    expect(screen.getByRole('button', { name: 'Durumu yenile' })).toBeTruthy()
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
      expect(await screen.findByText('Siparişin kontrol ediliyor')).toBeTruthy()

      await vi.advanceTimersByTimeAsync(POLL_LIMIT_MS)
      expect(await screen.findByText('Hâlâ kontrol ediliyor')).toBeTruthy()
      expect(screen.getByText('Kontrol devam ediyor. Biraz sonra tekrar dene.')).toBeTruthy()
      expect(screen.queryByText(/Alışverişler sekmesi/)).toBeNull()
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
    state.session = { access_token: 'user-token', user: { id: 'user-1' } }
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
