import { Text, View } from 'react-native'
import { appStyles } from '@/constants/app-styles'

/** What a tab shows before it has any data: one plain sentence and what to do next. */
export function EmptyState({ title, hint }: { title: string; hint: string }) {
  return (
    <View style={[appStyles.card, appStyles.stack, { padding: 16 }]}>
      <Text style={{ fontSize: 16, fontWeight: '600' }}>{title}</Text>
      <Text style={{ color: '#555555' }}>{hint}</Text>
    </View>
  )
}
