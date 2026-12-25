import { Text, View } from 'react-native'
import { useTheme } from '@/features/theme/theme-provider'

/** A label and its value on a hairline row. */
export function ReceiptRow({ label, value }: { label: string; value: string }) {
  const { ui } = useTheme()
  return (
    <View style={[ui.row, ui.rule, { flexWrap: 'wrap', gap: 8 }]}>
      <Text style={ui.muted}>{label}</Text>
      <Text style={[ui.amount, { marginLeft: 'auto', textAlign: 'right' }]}>{value}</Text>
    </View>
  )
}
