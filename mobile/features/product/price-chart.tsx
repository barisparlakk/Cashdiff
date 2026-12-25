// Two lines on one axis, both starting at 100: the price in lira and the same price in dollars (USDC).
// When the lira line climbs and the dollar line doesn't, the gap is the lira's fall, not the price's rise.
import { useState } from 'react'
import { LayoutChangeEvent, Text, View } from 'react-native'
import Svg, { Circle, Line, Polyline } from 'react-native-svg'
import { useTheme } from '@/features/theme/theme-provider'
import { indexed, Point } from './product-logic'

const HEIGHT = 200
const PAD = 10
const USD_DASH = '8 5'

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
    <View style={{ gap: 12 }}>
      <View
        accessibilityLabel={`${tryLabel}, ${usdLabel}`}
        onLayout={(e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width)}
        style={{ height: HEIGHT }}
      >
        {width > 0 ? (
          <Svg height={HEIGHT} width={width}>
            {[0, 1].map((f) => (
              <Line
                key={f}
                stroke={colors.line}
                x1={0}
                x2={width}
                y1={PAD + f * (HEIGHT - 2 * PAD)}
                y2={PAD + f * (HEIGHT - 2 * PAD)}
              />
            ))}
            {/* Where both lines started. */}
            <Line stroke={colors.faint} strokeDasharray="2 5" x1={0} x2={width} y1={y(100)} y2={y(100)} />
            {[
              { color: colors.chartUsd, dash: USD_DASH, values: usdIndex },
              { color: colors.chartTry, dash: undefined, values: tryIndex },
            ].map(({ color, dash, values }) => (
              <Polyline
                fill="none"
                key={color}
                points={line(values)}
                stroke={color}
                strokeDasharray={dash}
                strokeLinejoin="round"
                strokeWidth={2.5}
              />
            ))}
            {last >= 0 ? (
              <>
                {/* A ring for dollars, a dot for lira: told apart without colour. */}
                <Circle
                  cx={x(last)}
                  cy={y(usdIndex[last])}
                  fill={colors.bg}
                  r={5}
                  stroke={colors.chartUsd}
                  strokeWidth={2.5}
                />
                <Circle cx={x(last)} cy={y(tryIndex[last])} fill={colors.chartTry} r={5} />
              </>
            ) : null}
          </Svg>
        ) : null}
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 20 }}>
        <Legend color={colors.chartTry} label={tryLabel} />
        <Legend color={colors.chartUsd} dash={USD_DASH} label={usdLabel} />
      </View>
    </View>
  )
}

function Legend({ color, dash, label }: { color: string; dash?: string; label: string }) {
  const { ui } = useTheme()
  return (
    <View style={{ alignItems: 'center', flexDirection: 'row', gap: 8 }}>
      <Svg height={4} width={28}>
        <Line stroke={color} strokeDasharray={dash} strokeWidth={3} x1={0} x2={28} y1={2} y2={2} />
      </Svg>
      <Text style={ui.small}>{label}</Text>
    </View>
  )
}
