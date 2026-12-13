import { Text, View } from 'react-native'
import { useTheme } from '@/features/theme/theme-provider'

/** The wordmark's dropped dot, scaled to the section heading. */
export function SectionTitle({ children }: { children: string }) {
  const { colors, ui } = useTheme()
  const size = ui.h2.fontSize
  return (
    <View style={{ alignItems: 'center', flexDirection: 'row', flexShrink: 1, gap: 8 }}>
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
      {/* Remount on theme change: Android keeps the old text measurement and can clip the title. */}
      <Text accessibilityRole="header" key={colors.mode} style={[ui.h2, { flexShrink: 1 }]}>
        {children}
      </Text>
    </View>
  )
}
