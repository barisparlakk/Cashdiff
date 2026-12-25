import { Text, View } from 'react-native'
import { fonts } from '@/constants/theme'
import { useTheme } from '@/features/theme/theme-provider'

export type PillTone = 'yellow' | 'up' | 'down' | 'muted'

/** A status line: a dot and its word. Paid ('yellow') is the small dropped triangle. */
export function Pill({ label, tone = 'muted' }: { label: string; tone?: PillTone }) {
  const { colors } = useTheme()
  const dot = { up: colors.up, down: colors.down, muted: colors.faint, yellow: colors.paid }[tone]
  return (
    <View style={{ alignItems: 'center', flexDirection: 'row', flexShrink: 1, gap: 8 }}>
      {tone === 'yellow' ? (
        <View
          style={{
            borderLeftColor: 'transparent',
            borderLeftWidth: 5,
            borderRightColor: 'transparent',
            borderRightWidth: 5,
            borderTopColor: dot,
            borderTopWidth: 8,
          }}
        />
      ) : (
        <View style={{ backgroundColor: dot, borderRadius: 5, height: 9, width: 9 }} />
      )}
      <Text
        style={{
          color: tone === 'down' ? colors.down : colors.text,
          flexShrink: 1,
          fontFamily: fonts.semibold,
          fontSize: 14,
          lineHeight: 20,
        }}
      >
        {label}
      </Text>
    </View>
  )
}
