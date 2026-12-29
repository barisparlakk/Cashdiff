import { Linking, Pressable, Text } from 'react-native'
import { useTheme } from '@/features/theme/theme-provider'

/** "Data provided by CoinGecko", linked, on every view that shows its numbers (CoinGecko's attribution guide). */
export function CoinGeckoAttribution({ attribution }: { attribution: { text: string; url: string } }) {
  const { ui } = useTheme()
  return (
    <Pressable
      accessibilityRole="link"
      onPress={() => void Linking.openURL(attribution.url)}
      style={{ justifyContent: 'center', minHeight: 48 }}
    >
      <Text style={[ui.small, { textDecorationLine: 'underline' }]}>{attribution.text}</Text>
    </Pressable>
  )
}
