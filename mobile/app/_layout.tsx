import { Stack } from 'expo-router'
import { ShareIntentProvider } from 'expo-share-intent'
import { StatusBar } from 'expo-status-bar'
import 'react-native-reanimated'
import { AppProviders } from '@/components/app-providers'
import { t } from '@/constants/copy'
import { brandFont, colors } from '@/constants/theme'
import { PushRegistrar } from '@/features/push/push-feature'
import { ShareIntentRouter } from '@/features/track/share-intent-router'

export default function RootLayout() {
  return (
    // Outermost, as expo-share-intent asks, so a share is caught before anything else renders.
    <ShareIntentProvider>
      <AppProviders>
        <Stack
          screenOptions={{
            contentStyle: { backgroundColor: colors.navy },
            headerShadowVisible: false,
            headerStyle: { backgroundColor: colors.navy },
            headerTintColor: colors.text,
            headerTitleStyle: { fontFamily: brandFont },
          }}
        >
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          {/* Share to track keeps its light look until it moves to constants/theme. */}
          <Stack.Screen
            name="track"
            options={{
              contentStyle: { backgroundColor: '#f2f2f2' },
              headerStyle: { backgroundColor: '#ffffff' },
              headerTintColor: colors.navy,
              title: t.track.title,
            }}
          />
        </Stack>
        <ShareIntentRouter />
        <PushRegistrar />
        <StatusBar style="light" />
      </AppProviders>
    </ShareIntentProvider>
  )
}
