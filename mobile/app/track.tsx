import { useLocalSearchParams } from 'expo-router'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useTheme } from '@/features/theme/theme-provider'
import { TrackFeature } from '@/features/track/track-feature'

// Share to track (INTERFACES §15). Opened by a store app's Share menu (ShareIntentRouter), by the
// deep link cashdiff://track?url=<encoded link>, or from the Purchases tab with an empty link.
// The demo store's order page adds &order=<order no>&price=<kuruş>, so nothing is typed (#127).
export default function TrackScreen() {
  const params = useLocalSearchParams()
  // Ignore duplicate parameters instead of treating an array as an order number or URL.
  const url = typeof params.url === 'string' ? params.url : undefined
  const order = typeof params.order === 'string' ? params.order : undefined
  const price = typeof params.price === 'string' ? params.price : undefined
  const { ui } = useTheme()
  return (
    <SafeAreaView edges={['bottom']} style={ui.screen}>
      {/* A new share replaces the form, so the key follows the shared text. */}
      <TrackFeature
        key={JSON.stringify([url, order, price])}
        sharedText={url}
        initialOrder={order}
        initialPriceKurus={price}
      />
    </SafeAreaView>
  )
}
