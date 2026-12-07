import { Linking, Pressable, Text } from 'react-native'

/** "Data by CoinGecko", linked, on every view that shows its numbers (CoinGecko's attribution guide). */
export function CoinGeckoAttribution({ attribution }: { attribution: { text: string; url: string } }) {
  return (
    <Pressable accessibilityRole="link" onPress={() => void Linking.openURL(attribution.url)}>
      <Text style={{ color: '#555555', fontSize: 12, textDecorationLine: 'underline' }}>{attribution.text}</Text>
    </Pressable>
  )
}
