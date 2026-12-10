import { useLocalSearchParams } from 'expo-router'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useTheme } from '@/features/theme/theme-provider'
import { TrackFeature } from '@/features/track/track-feature'

// Share to track (INTERFACES §15). Opened by a store app's Share menu (ShareIntentRouter), by the
// deep link cashdiff://track?url=<encoded link>, or from the Purchases tab with an empty link.
// The demo store's order page adds &order=<order no>&price=<kuruş>, so nothing is typed (#127).
export default function TrackScreen() {
  const { url, order, price } = useLocalSearchParams<{ url?: string; order?: string; price?: string }>()
  const { ui } = useTheme()
  return (
    <SafeAreaView edges={['bottom']} style={ui.screen}>
      {/* A new share replaces the form, so the key follows the shared text. */}
      <TrackFeature
        key={`${url ?? ''}#${order ?? ''}`}
        sharedText={url}
        initialOrder={order}
        initialPriceKurus={price}
      />
    </SafeAreaView>
  )
}
