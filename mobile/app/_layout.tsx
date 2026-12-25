import { Stack, usePathname } from 'expo-router'
import { ShareIntentProvider, useShareIntentContext } from 'expo-share-intent'
import { StatusBar } from 'expo-status-bar'
import * as SystemUI from 'expo-system-ui'
import { useEffect } from 'react'
import 'react-native-reanimated'
import { AppProviders } from '@/components/app-providers'
import { t } from '@/constants/copy'
import { fonts } from '@/constants/theme'
import { PushRegistrar } from '@/features/push/push-feature'
import { PayoutCelebrationHost } from '@/features/refunds/payout-celebration'
import { statusBarStyleFor } from '@/features/theme/theme-logic'
import { useTheme } from '@/features/theme/theme-provider'
import { ShareIntentRouter } from '@/features/track/share-intent-router'
import { WelcomeProvider } from '@/features/welcome/welcome-provider'

// Anchor the root stack to the tabs: a cold start straight into /track (a share, a push, a deep link)
// still has Purchases underneath it, so Android Back from there lands on Home instead of closing the app.
export const unstable_settings = { anchor: '(tabs)' }

function RootNavigator() {
  const { colors, resolved } = useTheme()
  const { hasShareIntent } = useShareIntentContext()
  const pathname = usePathname()

  useEffect(() => {
    void SystemUI.setBackgroundColorAsync(colors.bg).catch(() => {})
  }, [colors.bg])

  return (
    <WelcomeProvider hasShareIntent={hasShareIntent} initialPathname={pathname}>
      <Stack
        screenOptions={{
          contentStyle: { backgroundColor: colors.bg },
          headerShadowVisible: false,
          headerStyle: { backgroundColor: colors.headerBg },
          headerTintColor: colors.text,
          headerTitleStyle: { fontFamily: fonts.semibold, fontSize: 17 },
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="track" options={{ title: t.track.title }} />
      </Stack>
      <ShareIntentRouter />
      <PushRegistrar />
      <PayoutCelebrationHost />
      <StatusBar style={statusBarStyleFor(resolved)} />
    </WelcomeProvider>
  )
}

export default function RootLayout() {
  return (
    // Outermost, as expo-share-intent asks, so a share is caught before anything else renders.
    <ShareIntentProvider>
      <AppProviders>
        <RootNavigator />
      </AppProviders>
    </ShareIntentProvider>
  )
}
