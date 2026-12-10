import { Stack } from 'expo-router'
import { ShareIntentProvider } from 'expo-share-intent'
import { StatusBar } from 'expo-status-bar'
import * as SystemUI from 'expo-system-ui'
import { useEffect } from 'react'
import 'react-native-reanimated'
import { AppProviders } from '@/components/app-providers'
import { t } from '@/constants/copy'
import { brandFont } from '@/constants/theme'
import { PushRegistrar } from '@/features/push/push-feature'
import { statusBarStyleFor } from '@/features/theme/theme-logic'
import { useTheme } from '@/features/theme/theme-provider'
import { ShareIntentRouter } from '@/features/track/share-intent-router'

function RootNavigator() {
  const { colors, resolved } = useTheme()

  useEffect(() => {
    void SystemUI.setBackgroundColorAsync(colors.bg).catch(() => {})
  }, [colors.bg])

  return (
    <>
      <Stack
        screenOptions={{
          contentStyle: { backgroundColor: colors.bg },
          headerShadowVisible: false,
          headerStyle: { backgroundColor: colors.headerBg },
          headerTintColor: colors.text,
          headerTitleStyle: { fontFamily: brandFont },
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="track" options={{ title: t.track.title }} />
      </Stack>
      <ShareIntentRouter />
      <PushRegistrar />
      <StatusBar style={statusBarStyleFor(resolved)} />
    </>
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
