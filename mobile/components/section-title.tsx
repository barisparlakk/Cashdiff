import { Text, View } from 'react-native'
import { useTheme } from '@/features/theme/theme-provider'

export function SectionTitle({ children }: { children: string }) {
  const { colors, ui } = useTheme()
  return (
    <View style={{ flexDirection: 'row', flexGrow: 1, flexShrink: 1 }}>
      {/* Width comes from the row, not the text: after a theme switch Android reused a stale text
          measurement and clipped long titles to one line. The key remounts it on theme change. */}
      <Text accessibilityRole="header" key={colors.mode} style={[ui.h2, { flex: 1 }]}>
        {children}
      </Text>
    </View>
  )
}
