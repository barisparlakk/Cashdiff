// Two lines on one axis, both starting at 100: the price in lira and the same price in dollars (USDC).
// When the lira line climbs and the dollar line doesn't, the gap is the lira's fall, not the price's rise.
import { useState } from 'react'
import { LayoutChangeEvent, Text, View } from 'react-native'
import Svg, { Line, Polyline } from 'react-native-svg'
import { indexed, Point } from './product-logic'

export const TRY_COLOR = '#b3261e'
export const USD_COLOR = '#1b6b30'
const HEIGHT = 180
const PAD = 8

export function PriceChart({ points, tryLabel, usdLabel }: { points: Point[]; tryLabel: string; usdLabel: string }) {
  const [width, setWidth] = useState(0)
  const { tryIndex, usdIndex } = indexed(points)
  const all = [...tryIndex, ...usdIndex, 100]
  const min = Math.min(...all)
  const max = Math.max(...all)
  const span = max - min || 1
  const x = (i: number) => PAD + (points.length < 2 ? 0 : (i / (points.length - 1)) * (width - 2 * PAD))
  const y = (v: number) => PAD + (1 - (v - min) / span) * (HEIGHT - 2 * PAD)
  const line = (values: number[]) => values.map((v, i) => `${x(i)},${y(v)}`).join(' ')

  return (
    <View>
      <View
        accessibilityLabel={`${tryLabel}, ${usdLabel}`}
        onLayout={(e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width)}
        style={{ height: HEIGHT }}
      >
        {width > 0 ? (
          <Svg height={HEIGHT} width={width}>
            <Line stroke="#d1d1d1" strokeDasharray="4 4" x1={PAD} x2={width - PAD} y1={y(100)} y2={y(100)} />
            <Polyline fill="none" points={line(tryIndex)} stroke={TRY_COLOR} strokeWidth={2.5} />
            <Polyline fill="none" points={line(usdIndex)} stroke={USD_COLOR} strokeWidth={2.5} />
          </Svg>
        ) : null}
      </View>
      <View style={{ flexDirection: 'row', gap: 16, marginTop: 4 }}>
        <Legend color={TRY_COLOR} label={tryLabel} />
        <Legend color={USD_COLOR} label={usdLabel} />
      </View>
    </View>
  )
}

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <View style={{ alignItems: 'center', flexDirection: 'row', gap: 6 }}>
      <View style={{ backgroundColor: color, height: 3, width: 16 }} />
      <Text style={{ color: '#555555', fontSize: 12 }}>{label}</Text>
    </View>
  )
}
