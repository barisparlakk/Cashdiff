import { Text, View } from 'react-native'
import { colors, ui } from '@/constants/theme'

/** What a tab shows before it has any data: one plain sentence and what to do next. */
export function EmptyState({ title, hint }: { title: string; hint: string }) {
  return (
    <View style={[ui.card, { alignItems: 'flex-start' }]}>
      <View
        style={{
          borderLeftColor: 'transparent',
          borderLeftWidth: 9,
          borderRightColor: 'transparent',
          borderRightWidth: 9,
          borderTopColor: colors.yellow,
          borderTopWidth: 14,
          marginBottom: 4,
        }}
      />
      <Text style={ui.h3}>{title}</Text>
      <Text style={ui.muted}>{hint}</Text>
    </View>
  )
}
