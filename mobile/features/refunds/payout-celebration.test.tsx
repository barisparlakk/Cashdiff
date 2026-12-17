import AsyncStorage from '@react-native-async-storage/async-storage'
import { act, fireEvent, waitFor } from '@testing-library/react-native'
import { Linking } from 'react-native'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { t } from '@/constants/copy'
import { renderWithProviders } from '@/test/test-utils'
import { PayoutCelebrationModal, PayoutCelebrationWatcher } from './payout-celebration'
import { seenRefundsStorageKey } from './payout-celebration-logic'
import { explorerTx } from './refunds-api'
import type { Market, Payout } from './refunds-logic'

type Q<T> = { data?: T; isLoading: boolean; isPending: boolean; isError: boolean; refetch: () => Promise<unknown> }

const mocks = vi.hoisted(() => ({
  payouts: null as unknown as Q<Payout[]>,
  market: null as unknown as Q<Market>,
  haptic: vi.fn(async () => {}),
  onNotificationReceived: null as ((n: { request: { content: { data: unknown } } }) => void) | null,
}))

vi.mock('expo-haptics', () => ({
  NotificationFeedbackType: { Success: 'success' },
  notificationAsync: mocks.haptic,
}))

vi.mock('expo-notifications', () => ({
  addNotificationReceivedListener: (cb: (n: { request: { content: { data: unknown } } }) => void) => {
    mocks.onNotificationReceived = cb
    return {
      remove: () => {
        if (mocks.onNotificationReceived === cb) mocks.onNotificationReceived = null
      },
    }
  },
}))

vi.mock('./use-refunds', () => ({
  usePayouts: () => mocks.payouts,
  useMarket: () => mocks.market,
}))

const market: Market = {
  kurus_per_usdc: 5100,
  at: '2026-12-08T12:00:00.000Z',
  history: [{ day: '2026-12-08', kurus_per_usdc: 5100 }],
  attribution: { text: 'Data provided by CoinGecko', url: 'https://www.coingecko.com/en/coins/usd-coin' },
}

const existingPayout: Payout = {
  policyId: 'pol-old',
  amountUsdc: 5_000_000,
  createdAt: '2026-12-01T10:00:00Z',
  tx: 'sig-old',
  title: 'Eski Ürün',
  store: 'demo',
}

const newPayout: Payout = {
  policyId: 'pol-new',
  amountUsdc: 10_000_000,
  createdAt: '2026-12-08T10:00:00Z',
  tx: 'sig-new-123',
  title: 'Kablosuz Kulaklık',
  store: 'demo',
}

function makeQuery<T>(data: T | undefined, opts: { isLoading?: boolean; refetch?: () => Promise<unknown> } = {}): Q<T> {
  return {
    data,
    isLoading: opts.isLoading ?? false,
    isPending: data === undefined,
    isError: false,
    refetch: opts.refetch ?? vi.fn(async () => null),
  }
}

describe('PayoutCelebrationWatcher', () => {
  beforeEach(async () => {
    await AsyncStorage.clear()
    mocks.haptic.mockClear()
    mocks.onNotificationReceived = null
    mocks.market = makeQuery(market)
    mocks.payouts = makeQuery([])
  })

  it('shows celebration for a new paid refund, fires success haptic, opens Solana Explorer, and remembers it', async () => {
    await AsyncStorage.setItem(seenRefundsStorageKey('u1'), JSON.stringify([existingPayout.policyId]))
    mocks.payouts = makeQuery([newPayout, existingPayout])
    const openURL = vi.spyOn(Linking, 'openURL').mockResolvedValue()

    try {
      const screen = await renderWithProviders(<PayoutCelebrationWatcher userId="u1" />)

      // 10 USDC * 5100 kuruş/USDC = 510,00 ₺
      await waitFor(() => expect(screen.getByText('510,00 ₺ geri kazandın')).toBeTruthy())
      expect(screen.getByText('10,00 USDC')).toBeTruthy()
      expect(screen.getByText('Data provided by CoinGecko')).toBeTruthy()
      expect(screen.getByText('Kablosuz Kulaklık')).toBeTruthy()
      expect(mocks.haptic).toHaveBeenCalledWith('success')

      // Explorer button opens the devnet tx URL
      await fireEvent.press(screen.getByRole('button', { name: t.celebration.viewExplorer }))
      expect(openURL).toHaveBeenCalledWith(explorerTx('sig-new-123'))

      // Dismiss with Tamam
      await fireEvent.press(screen.getByRole('button', { name: t.celebration.done }))
      await waitFor(() => expect(screen.queryByText('510,00 ₺ geri kazandın')).toBeNull())

      // Persisted in AsyncStorage so it never repeats on reload
      const stored = JSON.parse((await AsyncStorage.getItem(seenRefundsStorageKey('u1'))) ?? '[]') as string[]
      expect(stored).toContain('pol-new')
      await screen.unmount()

      mocks.haptic.mockClear()
      const second = await renderWithProviders(<PayoutCelebrationWatcher userId="u1" />)
      await waitFor(() => expect(second.queryByText('510,00 ₺ geri kazandın')).toBeNull())
      expect(mocks.haptic).not.toHaveBeenCalled()
      await second.unmount()
    } finally {
      openURL.mockRestore()
    }
  })

  it('marks pre-existing refunds as seen on first install without showing celebration, then celebrates a later refund', async () => {
    mocks.payouts = makeQuery([existingPayout])

    const screen = await renderWithProviders(<PayoutCelebrationWatcher userId="u1" />)

    await waitFor(async () => {
      const raw = await AsyncStorage.getItem(seenRefundsStorageKey('u1'))
      expect(raw).toBe(JSON.stringify([existingPayout.policyId]))
    })
    expect(screen.queryByText(/geri kazandın/)).toBeNull()
    expect(mocks.haptic).not.toHaveBeenCalled()

    // Later, a new refund arrives in the refreshed list
    mocks.payouts = makeQuery([newPayout, existingPayout])
    await screen.rerender(<PayoutCelebrationWatcher userId="u1" />)

    await waitFor(() => expect(screen.getByText('510,00 ₺ geri kazandın')).toBeTruthy())
    expect(mocks.haptic).toHaveBeenCalledTimes(1)
  })

  it('does not show for already-seen refunds', async () => {
    await AsyncStorage.setItem(seenRefundsStorageKey('u1'), JSON.stringify([newPayout.policyId]))
    mocks.payouts = makeQuery([newPayout])

    const screen = await renderWithProviders(<PayoutCelebrationWatcher userId="u1" />)
    await act(async () => {
      await Promise.resolve()
    })
    expect(screen.queryByText(/geri kazandın/)).toBeNull()
    expect(mocks.haptic).not.toHaveBeenCalled()
  })

  it('refetches payouts when a foreground refund push arrives while the app is open', async () => {
    await AsyncStorage.setItem(seenRefundsStorageKey('u1'), JSON.stringify([]))
    const refetch = vi.fn(async () => null)
    mocks.payouts = makeQuery([], { refetch })

    const screen = await renderWithProviders(<PayoutCelebrationWatcher userId="u1" />)
    await waitFor(() => expect(mocks.onNotificationReceived).not.toBeNull())

    await act(async () => {
      mocks.onNotificationReceived?.({
        request: { content: { data: { type: 'refund', policy_id: newPayout.policyId } } },
      })
    })
    expect(refetch).toHaveBeenCalledTimes(1)

    // Non-refund push does not trigger refetch
    await act(async () => {
      mocks.onNotificationReceived?.({
        request: { content: { data: { type: 'other' } } },
      })
    })
    expect(refetch).toHaveBeenCalledTimes(1)

    await screen.unmount()
  })

  it('falls back to USDC headline when market rate is unavailable and hides Explorer button without tx', async () => {
    const noTx: Payout = { ...newPayout, tx: null }
    const screen = await renderWithProviders(<PayoutCelebrationModal market={null} onDismiss={vi.fn()} payout={noTx} />)

    expect(screen.getByText('10,00 USDC geri kazandın')).toBeTruthy()
    expect(screen.queryByRole('button', { name: t.celebration.viewExplorer })).toBeNull()
    expect(screen.getByRole('button', { name: t.celebration.done })).toBeTruthy()
  })

  it('previews an example refund with a clear disclaimer, no transaction link and no side effects', async () => {
    const openURL = vi.spyOn(Linking, 'openURL').mockResolvedValue(undefined)
    const setItem = vi.spyOn(AsyncStorage, 'setItem')
    const multiSet = vi.spyOn(AsyncStorage, 'multiSet')
    const onDismiss = vi.fn()
    // A rate and a payout with a tx are passed on purpose: preview mode must ignore both.
    const screen = await renderWithProviders(
      <PayoutCelebrationModal market={market} onDismiss={onDismiss} payout={existingPayout} preview />,
    )

    expect(screen.getByText('Örnek iade')).toBeTruthy()
    expect(screen.getByText('Bu bir önizleme. Cüzdanına ödeme yapılmadı.')).toBeTruthy()
    expect(screen.getByText('Fark 150,00 ₺')).toBeTruthy()
    expect(screen.getByText('Ödedin 1.299,00 ₺ · Şimdi 1.149,00 ₺')).toBeTruthy()
    expect(screen.getByText('Yaklaşık 2,93 test USDC')).toBeTruthy()
    expect(screen.queryByText(/geri kazandın/)).toBeNull()
    expect(screen.queryByText(existingPayout.title!)).toBeNull()
    expect(screen.queryByText('Data provided by CoinGecko')).toBeNull()

    expect(screen.queryByRole('button', { name: t.celebration.viewExplorer })).toBeNull()
    expect(openURL).not.toHaveBeenCalled()
    expect(mocks.haptic).not.toHaveBeenCalled()
    expect(setItem).not.toHaveBeenCalled()
    expect(multiSet).not.toHaveBeenCalled()
    expect(await AsyncStorage.getAllKeys()).toEqual([])

    await fireEvent.press(screen.getByRole('button', { name: t.celebration.done }))
    expect(onDismiss).toHaveBeenCalledTimes(1)
    setItem.mockRestore()
    multiSet.mockRestore()
    openURL.mockRestore()
  })

  it('still celebrates a real payout with the haptic and the Explorer button', async () => {
    const screen = await renderWithProviders(
      <PayoutCelebrationModal market={market} onDismiss={vi.fn()} payout={newPayout} />,
    )
    expect(screen.getByRole('button', { name: t.celebration.viewExplorer })).toBeTruthy()
    expect(screen.queryByText('Bu bir önizleme. Cüzdanına ödeme yapılmadı.')).toBeNull()
    await waitFor(() => expect(mocks.haptic).toHaveBeenCalledTimes(1))
  })
})
