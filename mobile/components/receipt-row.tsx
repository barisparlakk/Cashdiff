import { Text, View } from 'react-native'
import Svg, { Line } from 'react-native-svg'
import { darkColors, darkUi } from '@/constants/theme'

/** A receipt always uses navy paper, including in the light theme. */
export function ReceiptRow({ label, total, value }: { label: string; total?: boolean; value: string }) {
  return (
    <View style={{ alignItems: 'center', flexDirection: 'row', flexWrap: 'wrap', columnGap: 8 }}>
      <Text style={[darkUi.muted, { maxWidth: '100%' }]}>{label}</Text>
      <View style={{ flex: 1 }}>
        <Svg height={2} width="100%">
          <Line x1="0" x2="100%" y1={1} y2={1} stroke={darkColors.receiptRule} strokeDasharray="1 4" strokeWidth={2} />
        </Svg>
      </View>
      <Text
        style={[
          total ? darkUi.big : darkUi.amount,
          total && { color: darkColors.receiptTotal },
          { marginLeft: 'auto', maxWidth: '100%', textAlign: 'right' },
        ]}
      >
        {value}
      </Text>
    </View>
  )
}
