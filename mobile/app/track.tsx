import { useLocalSearchParams } from 'expo-router'
import { SafeAreaView } from 'react-native-safe-area-context'
import { appStyles } from '@/constants/app-styles'
import { TrackFeature } from '@/features/track/track-feature'

// Share to track (INTERFACES §15). Opened by a store app's Share menu (ShareIntentRouter), by the
// deep link cashdiff://track?url=<encoded link>, or from the Purchases tab with an empty link.
// The demo store's order page adds &order=<order no>&price=<kuruş>, so nothing is typed (#127).
export default function TrackScreen() {
  const { url, order, price } = useLocalSearchParams<{ url?: string; order?: string; price?: string }>()
  return (
    <SafeAreaView edges={['bottom']} style={[appStyles.screen, { paddingHorizontal: 0 }]}>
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
