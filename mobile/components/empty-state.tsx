import { Text, View } from 'react-native'
import { useTheme } from '@/features/theme/theme-provider'

/** What a tab shows before it has any data: one plain sentence and what to do next. */
export function EmptyState({ title, hint }: { title: string; hint: string }) {
  const { colors, ui } = useTheme()
  return (
    <View style={[ui.card, { alignItems: 'flex-start' }]}>
      <View
        style={{
          borderLeftColor: 'transparent',
          borderLeftWidth: 9,
          borderRightColor: 'transparent',
          borderRightWidth: 9,
          borderTopColor: colors.accent,
          borderTopWidth: 14,
          marginBottom: 4,
        }}
      />
      <Text style={ui.h3}>{title}</Text>
      <Text style={ui.muted}>{hint}</Text>
    </View>
  )
}
