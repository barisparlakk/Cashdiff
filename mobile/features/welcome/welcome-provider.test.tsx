import AsyncStorage from '@react-native-async-storage/async-storage'
import { fireEvent, waitFor } from '@testing-library/react-native'
import { Linking, Pressable, Text } from 'react-native'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { t } from '@/constants/copy'
import { WALLET_STORE_URL } from '@/features/wallet/wallet-logic'
import { renderWithProviders } from '@/test/test-utils'
import { WELCOME_STORAGE_KEY } from './welcome-logic'
import { useWelcome, WelcomeProvider } from './welcome-provider'

function AppProbe() {
  const { replayWelcome } = useWelcome()
  return (
    <>
      <Text>Ana ekran</Text>
      <Pressable accessibilityRole="button" onPress={replayWelcome}>
        <Text>Tekrar</Text>
      </Pressable>
    </>
  )
}

describe('WelcomeProvider', () => {
  beforeEach(async () => {
    await AsyncStorage.clear()
  })

  it('shows once on first launch, walks Next -> Next -> Start, opens Phantom link, and remembers completion', async () => {
    const openURL = vi.spyOn(Linking, 'openURL').mockResolvedValue()
    try {
      const screen = await renderWithProviders(
        <WelcomeProvider initialUrl={null}>
          <AppProbe />
        </WelcomeProvider>,
      )

      await waitFor(() => expect(screen.getByText(t.welcome.cards[0].title)).toBeTruthy())
      expect(screen.getByRole('button', { name: t.welcome.skip })).toBeTruthy()
      // The promise card: the real 30-day + 24-hour rule and the test-USDC cap; still three cards.
      expect(
        screen.getByText(
          'Fiyatı 30 gün izleriz. Fiyat düşüp 24 saat düşük kalırsa farkı geri alırsın; alışveriş başına en fazla 5 test USDC.',
        ),
      ).toBeTruthy()
      expect(screen.getByText('Solana devnet · Gerçek para kullanılmaz.')).toBeTruthy()
      expect(t.welcome.cards).toHaveLength(3)
      expect(screen.getByRole('button', { name: t.welcome.next })).toBeTruthy()

      // Step 1 -> Step 2
      await fireEvent.press(screen.getByRole('button', { name: t.welcome.next }))
      expect(screen.getByRole('button', { name: t.welcome.skip })).toBeTruthy()
      expect(screen.getByRole('button', { name: t.welcome.next })).toBeTruthy()

      // Step 2 -> Step 3
      await fireEvent.press(screen.getByRole('button', { name: t.welcome.next }))
      expect(screen.getByRole('button', { name: t.welcome.skip })).toBeTruthy()
      expect(screen.getByRole('button', { name: t.welcome.start })).toBeTruthy()

      // Phantom download link on card 3 reuses WALLET_STORE_URL
      await fireEvent.press(screen.getByRole('link', { name: t.welcome.getWallet }))
      expect(openURL).toHaveBeenCalledWith(WALLET_STORE_URL)

      // Finish with Start
      await fireEvent.press(screen.getByRole('button', { name: t.welcome.start }))
      await waitFor(() => expect(screen.queryByText(t.welcome.cards[0].title)).toBeNull())
      expect(await AsyncStorage.getItem(WELCOME_STORAGE_KEY)).toBe('1')
      await screen.unmount()

      // Second launch does not show welcome again
      const second = await renderWithProviders(
        <WelcomeProvider initialUrl={null}>
          <AppProbe />
        </WelcomeProvider>,
      )
      // Give async check time to settle
      await waitFor(() => expect(second.getByText('Ana ekran')).toBeTruthy())
      expect(second.queryByText(t.welcome.cards[0].title)).toBeNull()
      await second.unmount()
    } finally {
      openURL.mockRestore()
    }
  })

  it('can be skipped with Geç and persists seen state', async () => {
    const screen = await renderWithProviders(
      <WelcomeProvider initialUrl={null}>
        <AppProbe />
      </WelcomeProvider>,
    )

    await waitFor(() => expect(screen.getByRole('button', { name: t.welcome.skip })).toBeTruthy())
    await fireEvent.press(screen.getByRole('button', { name: t.welcome.skip }))

    await waitFor(() => expect(screen.queryByText(t.welcome.cards[0].title)).toBeNull())
    expect(await AsyncStorage.getItem(WELCOME_STORAGE_KEY)).toBe('1')
  })

  it('skips welcome on deep-link entry without marking it seen so the next normal launch shows it', async () => {
    const first = await renderWithProviders(
      <WelcomeProvider initialUrl="cashdiff://track?url=https%3A%2F%2Fdemo.cashdiff.com%2Fp%2F1">
        <AppProbe />
      </WelcomeProvider>,
    )

    await waitFor(() => expect(first.getByText('Ana ekran')).toBeTruthy())
    expect(first.queryByText(t.welcome.cards[0].title)).toBeNull()
    expect(await AsyncStorage.getItem(WELCOME_STORAGE_KEY)).toBeNull()
    await first.unmount()

    // Next regular launch shows welcome
    const second = await renderWithProviders(
      <WelcomeProvider initialUrl={null}>
        <AppProbe />
      </WelcomeProvider>,
    )
    await waitFor(() => expect(second.getByText(t.welcome.cards[0].title)).toBeTruthy())
    await second.unmount()
  })

  it('skips welcome on share-to-track entry without marking it seen', async () => {
    const screen = await renderWithProviders(
      <WelcomeProvider hasShareIntent initialUrl={null}>
        <AppProbe />
      </WelcomeProvider>,
    )

    await waitFor(() => expect(screen.getByText('Ana ekran')).toBeTruthy())
    expect(screen.queryByText(t.welcome.cards[0].title)).toBeNull()
    expect(await AsyncStorage.getItem(WELCOME_STORAGE_KEY)).toBeNull()
  })

  it('does not block the app when AsyncStorage fails', async () => {
    const getItem = vi.spyOn(AsyncStorage, 'getItem').mockRejectedValueOnce(new Error('storage down'))
    try {
      const screen = await renderWithProviders(
        <WelcomeProvider initialUrl={null}>
          <AppProbe />
        </WelcomeProvider>,
      )
      await waitFor(() => expect(screen.getByText('Ana ekran')).toBeTruthy())
      expect(screen.queryByText(t.welcome.cards[0].title)).toBeNull()
    } finally {
      getItem.mockRestore()
    }
  })

  it('replays welcome from step 1 when triggered after completion', async () => {
    await AsyncStorage.setItem(WELCOME_STORAGE_KEY, '1')
    const screen = await renderWithProviders(
      <WelcomeProvider initialUrl={null}>
        <AppProbe />
      </WelcomeProvider>,
    )
    await waitFor(() => expect(screen.getByText('Ana ekran')).toBeTruthy())
    expect(screen.queryByText(t.welcome.cards[0].title)).toBeNull()

    await fireEvent.press(screen.getByRole('button', { name: 'Tekrar' }))
    await waitFor(() => expect(screen.getByText(t.welcome.cards[0].title)).toBeTruthy())
    expect(screen.getByRole('button', { name: t.welcome.next })).toBeTruthy()
  })
})
