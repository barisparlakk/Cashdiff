import { Text, View } from 'react-native'
import { useTheme } from '@/features/theme/theme-provider'

/** The wordmark's dropped dot, scaled to the section heading. */
export function SectionTitle({ children }: { children: string }) {
  const { colors, ui } = useTheme()
  const size = ui.h2.fontSize
  return (
    <View style={{ alignItems: 'center', flexDirection: 'row', flexGrow: 1, flexShrink: 1, gap: 8 }}>
      <View
        style={{
          borderLeftColor: 'transparent',
          borderLeftWidth: size * 0.28,
          borderRightColor: 'transparent',
          borderRightWidth: size * 0.28,
          borderTopColor: colors.yellow,
          borderTopWidth: size * 0.42,
        }}
      />
      {/* Width comes from the row, not the text: after a theme switch Android reused a stale text
          measurement and clipped long titles to one line. The key remounts it on theme change. */}
      <Text accessibilityRole="header" key={colors.mode} style={[ui.h2, { flex: 1 }]}>
        {children}
      </Text>
    </View>
  )
}
