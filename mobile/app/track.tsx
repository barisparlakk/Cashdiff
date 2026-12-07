import { useLocalSearchParams } from 'expo-router'
import { SafeAreaView } from 'react-native-safe-area-context'
import { appStyles } from '@/constants/app-styles'
import { TrackFeature } from '@/features/track/track-feature'

// Share to track (INTERFACES §15). Opened by a store app's Share menu (ShareIntentRouter), by the
// deep link cashdiff://track?url=<encoded link>, or from the Purchases tab with an empty link.
export default function TrackScreen() {
  const { url } = useLocalSearchParams<{ url?: string }>()
  return (
    <SafeAreaView edges={['bottom']} style={[appStyles.screen, { paddingHorizontal: 0 }]}>
      {/* A new share replaces the form, so the key follows the shared text. */}
      <TrackFeature key={url ?? ''} sharedText={url} />
    </SafeAreaView>
  )
}
