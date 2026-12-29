import { Text, View } from 'react-native'
import { brandFont, fonts } from '@/constants/theme'
import { useTheme } from '@/features/theme/theme-provider'

/**
 * The brand wordmark (docs/PRODUCT.md, "Brand"): lowercase "cashdıff" whose dotless ı has a small
 * yellow triangle for a dot, the "dropped" dot. Same proportions as web/app/Wordmark.tsx.
 */
export function Wordmark({ size = 22 }: { size?: number }) {
  const { colors } = useTheme()
  const text = { color: colors.text, fontFamily: brandFont, fontSize: size, letterSpacing: -0.03 * size }
  return (
    <View accessibilityLabel="CashDiff" accessibilityRole="header" accessible style={{ flexDirection: 'row' }}>
      <Text style={text}>cashd</Text>
      <View>
        <Text style={[text, { letterSpacing: 0 }]}>ı</Text>
        <View
          style={{
            alignSelf: 'center',
            borderLeftColor: 'transparent',
            borderLeftWidth: 0.085 * size,
            borderRightColor: 'transparent',
            borderRightWidth: 0.085 * size,
            borderTopColor: colors.paid,
            borderTopWidth: 0.13 * size,
            position: 'absolute',
            top: 0.3 * size,
          }}
        />
      </View>
      <Text style={text}>ff</Text>
    </View>
  )
}

/** "Devnet" next to the wordmark, as on the web header. */
export function NetworkTag({ label }: { label: string }) {
  const { colors } = useTheme()
  return <Text style={{ color: colors.muted, fontFamily: fonts.regular, fontSize: 14 }}>{label}</Text>
}
