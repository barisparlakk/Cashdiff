import { Stack } from 'expo-router'
import { ShareIntentProvider } from 'expo-share-intent'
import { StatusBar } from 'expo-status-bar'
import 'react-native-reanimated'
import { AppProviders } from '@/components/app-providers'
import { t } from '@/constants/copy'
import { ShareIntentRouter } from '@/features/track/share-intent-router'

export default function RootLayout() {
  return (
    // Outermost, as expo-share-intent asks, so a share is caught before anything else renders.
    <ShareIntentProvider>
      <AppProviders>
        <Stack>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="track" options={{ title: t.track.title }} />
        </Stack>
        <ShareIntentRouter />
        <StatusBar style="auto" />
      </AppProviders>
    </ShareIntentProvider>
  )
}
