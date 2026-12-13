import { Text, View } from 'react-native'
import { SectionTitle } from '@/components/section-title'
import { useTheme } from '@/features/theme/theme-provider'

/** What a tab shows before it has any data: one plain sentence and what to do next. */
export function EmptyState({ title, hint }: { title: string; hint: string }) {
  const { ui } = useTheme()
  return (
    <View style={[ui.card, { alignItems: 'flex-start' }]}>
      <SectionTitle>{title}</SectionTitle>
      <Text style={ui.muted}>{hint}</Text>
    </View>
  )
}
