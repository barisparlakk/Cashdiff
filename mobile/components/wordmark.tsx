import { Text, View } from 'react-native'
import { brandFont } from '@/constants/theme'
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
            borderTopColor: colors.accent,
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

/** The small yellow "Devnet" tag next to the wordmark, as on the web header. */
export function NetworkTag({ label }: { label: string }) {
  const { colors } = useTheme()
  return (
    <View style={{ backgroundColor: colors.accent, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2 }}>
      <Text style={{ color: colors.accentText, fontSize: 11, fontWeight: '700' }}>{label}</Text>
    </View>
  )
}
