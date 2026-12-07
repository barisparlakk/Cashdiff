import { Linking, Pressable, Text } from 'react-native'
import { ui } from '@/constants/theme'

/** "Data by CoinGecko", linked, on every view that shows its numbers (CoinGecko's attribution guide). */
export function CoinGeckoAttribution({ attribution }: { attribution: { text: string; url: string } }) {
  return (
    <Pressable accessibilityRole="link" onPress={() => void Linking.openURL(attribution.url)}>
      <Text style={[ui.small, { textDecorationLine: 'underline' }]}>{attribution.text}</Text>
    </Pressable>
  )
}
