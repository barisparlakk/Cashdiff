import AsyncStorage from '@react-native-async-storage/async-storage'
import { fireEvent, waitFor } from '@testing-library/react-native'
import { useEffect } from 'react'
import { Linking } from 'react-native'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AppearanceCard, HelpPrivacyCard, LEGAL_URLS, NotificationsCard } from '@/features/settings/settings-sections'
import { THEME_STORAGE_KEY } from '@/features/theme/theme-logic'
import { WELCOME_STORAGE_KEY } from '@/features/welcome/welcome-logic'
import { WelcomeProvider } from '@/features/welcome/welcome-provider'
import { renderWithProviders } from '@/test/test-utils'

const notif = vi.hoisted(() => ({
  AndroidImportance: { HIGH: 4 },
  getPermissionsAsync: vi.fn(async () => ({ status: 'undetermined', canAskAgain: true })),
  requestPermissionsAsync: vi.fn(async () => ({ status: 'granted', canAskAgain: true })),
  setNotificationChannelAsync: vi.fn(async () => {}),
}))

vi.mock('expo-notifications', () => notif)
vi.mock('expo-constants', () => ({ default: { expoConfig: { version: '1.0.0' } } }))
vi.mock('expo-router', () => ({
  useFocusEffect: (cb: () => void) => {
    useEffect(() => cb(), [cb])
  },
}))

describe('Settings sections', () => {
  beforeEach(async () => {
    await AsyncStorage.clear()
    notif.getPermissionsAsync.mockReset()
    notif.requestPermissionsAsync.mockReset()
    notif.setNotificationChannelAsync.mockClear()
  })

  it('persists System / Light / Dark selection in AppearanceCard', async () => {
    const screen = await renderWithProviders(<AppearanceCard />)
    await fireEvent.press(screen.getByRole('radio', { name: 'Açık' }))
    expect(await AsyncStorage.getItem(THEME_STORAGE_KEY)).toBe('light')
    expect(screen.getByRole('radio', { name: 'Açık' }).props.accessibilityState.selected).toBe(true)

    await fireEvent.press(screen.getByRole('radio', { name: 'Koyu' }))
    expect(await AsyncStorage.getItem(THEME_STORAGE_KEY)).toBe('dark')
    expect(screen.getByRole('radio', { name: 'Koyu' }).props.accessibilityState.selected).toBe(true)
  })

  it('shows notification status and opens OS settings', async () => {
    notif.getPermissionsAsync.mockResolvedValue({ status: 'undetermined', canAskAgain: true })
    const openSettings = vi.spyOn(Linking, 'openSettings').mockResolvedValue()

    const screen = await renderWithProviders(<NotificationsCard />)
    await waitFor(() => expect(screen.getByText('İzin bekleniyor')).toBeTruthy())

    await fireEvent.press(screen.getByRole('button', { name: 'Sistem ayarlarını aç' }))
    expect(openSettings).toHaveBeenCalledTimes(1)
    openSettings.mockRestore()
  })

  it('requests notification permission when the user taps Enable notifications in Settings', async () => {
    notif.getPermissionsAsync.mockResolvedValue({ status: 'undetermined', canAskAgain: true })
    notif.requestPermissionsAsync.mockResolvedValue({ status: 'granted', canAskAgain: true })

    const screen = await renderWithProviders(<NotificationsCard />)
    await waitFor(() => expect(screen.getByText('İzin bekleniyor')).toBeTruthy())

    await fireEvent.press(screen.getByRole('button', { name: 'Bildirimleri aç' }))
    await waitFor(() => expect(notif.requestPermissionsAsync).toHaveBeenCalledTimes(1))
    await waitFor(() => expect(screen.getByText('Açık')).toBeTruthy())
  })

  it('links to FAQ, Terms, Privacy, and Contact in HelpPrivacyCard', async () => {
    const openURL = vi.spyOn(Linking, 'openURL').mockResolvedValue()
    const screen = await renderWithProviders(<HelpPrivacyCard />)

    await fireEvent.press(screen.getByRole('link', { name: 'Kullanım koşulları' }))
    expect(openURL).toHaveBeenCalledWith(LEGAL_URLS.terms)

    await fireEvent.press(screen.getByRole('link', { name: 'Gizlilik politikası (KVKK)' }))
    expect(openURL).toHaveBeenCalledWith(LEGAL_URLS.privacy)

    await fireEvent.press(screen.getByRole('link', { name: 'Sıkça sorulan sorular' }))
    expect(openURL).toHaveBeenCalledWith(LEGAL_URLS.faq)

    expect(screen.getByText('CashDiff v1.0.0 · Devnet')).toBeTruthy()
    openURL.mockRestore()
  })

  it('replays the welcome cards when tapping Tanıtımı tekrar göster in HelpPrivacyCard', async () => {
    await AsyncStorage.setItem(WELCOME_STORAGE_KEY, '1')
    const screen = await renderWithProviders(
      <WelcomeProvider initialUrl={null}>
        <HelpPrivacyCard />
      </WelcomeProvider>,
    )

    expect(screen.queryByText('Fiyat düşerse farkı geri al')).toBeNull()
    await fireEvent.press(screen.getByRole('button', { name: 'Tanıtımı tekrar göster' }))
    await waitFor(() => expect(screen.getByText('Fiyat düşerse farkı geri al')).toBeTruthy())
  })
})
