// Two lines on one axis, both starting at 100: the price in lira and the same price in dollars (USDC).
// When the lira line climbs and the dollar line doesn't, the gap is the lira's fall, not the price's rise.
import { useState } from 'react'
import { LayoutChangeEvent, Text, View } from 'react-native'
import Svg, { Circle, Line, Polyline } from 'react-native-svg'
import { useTheme } from '@/features/theme/theme-provider'
import { indexed, Point } from './product-logic'

const HEIGHT = 200
const PAD = 10

export function PriceChart({ points, tryLabel, usdLabel }: { points: Point[]; tryLabel: string; usdLabel: string }) {
  const { colors } = useTheme()
  const [width, setWidth] = useState(0)
  const { tryIndex, usdIndex } = indexed(points)
  const all = [...tryIndex, ...usdIndex, 100]
  const min = Math.min(...all)
  const max = Math.max(...all)
  const span = max - min || 1
  const x = (i: number) => PAD + (points.length < 2 ? 0 : (i / (points.length - 1)) * (width - 2 * PAD))
  const y = (v: number) => PAD + (1 - (v - min) / span) * (HEIGHT - 2 * PAD)
  const line = (values: number[]) => values.map((v, i) => `${x(i)},${y(v)}`).join(' ')
  const last = points.length - 1

  return (
    <View style={{ gap: 10 }}>
      <View
        accessibilityLabel={`${tryLabel}, ${usdLabel}`}
        onLayout={(e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width)}
        style={{ backgroundColor: colors.surfaceSubtle, borderRadius: 14, height: HEIGHT }}
      >
        {width > 0 ? (
          <Svg height={HEIGHT} width={width}>
            {[0.25, 0.5, 0.75].map((f) => (
              <Line
                key={f}
                stroke={colors.line}
                x1={PAD}
                x2={width - PAD}
                y1={PAD + f * (HEIGHT - 2 * PAD)}
                y2={PAD + f * (HEIGHT - 2 * PAD)}
              />
            ))}
            <Line stroke={colors.faint} strokeDasharray="4 4" x1={PAD} x2={width - PAD} y1={y(100)} y2={y(100)} />
            {[
              { color: colors.chartUsd, values: usdIndex },
              { color: colors.chartTry, values: tryIndex },
            ].map(({ color, values }) => (
              <Polyline
                fill="none"
                key={color}
                points={line(values)}
                stroke={color}
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={3}
              />
            ))}
            {last >= 0 ? (
              <>
                <Circle cx={x(last)} cy={y(usdIndex[last])} fill={colors.chartUsd} r={4.5} />
                <Circle cx={x(last)} cy={y(tryIndex[last])} fill={colors.chartTry} r={4.5} />
              </>
            ) : null}
          </Svg>
        ) : null}
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 16 }}>
        <Legend color={colors.chartTry} label={tryLabel} textColor={colors.muted} />
        <Legend color={colors.chartUsd} label={usdLabel} textColor={colors.muted} />
      </View>
    </View>
  )
}

function Legend({ color, label, textColor }: { color: string; label: string; textColor: string }) {
  return (
    <View style={{ alignItems: 'center', flexDirection: 'row', gap: 6 }}>
      <View style={{ backgroundColor: color, borderRadius: 2, height: 4, width: 16 }} />
      <Text style={{ color: textColor, fontSize: 12 }}>{label}</Text>
    </View>
  )
}
