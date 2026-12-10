import type { ColorValue } from 'react-native'
import Svg, { Circle, Line, Path, Polyline, Rect } from 'react-native-svg'

export type AppIconName =
  | 'alert'
  | 'bag'
  | 'bell'
  | 'check'
  | 'chevronRight'
  | 'clipboard'
  | 'clock'
  | 'copy'
  | 'externalLink'
  | 'lock'
  | 'plus'
  | 'shield'
  | 'store'
  | 'tag'
  | 'wallet'
  | 'xCircle'

const icons: Record<AppIconName, (c: ColorValue) => React.ReactNode> = {
  alert: (c) => (
    <>
      <Circle cx={12} cy={12} fill="none" r={9} stroke={c} strokeWidth={1.8} />
      <Line stroke={c} strokeLinecap="round" strokeWidth={2} x1={12} x2={12} y1={8} y2={13} />
      <Circle cx={12} cy={16.5} fill={c} r={1} />
    </>
  ),
  bag: (c) => (
    <>
      <Path d="M5 8h14l-1 12H6L5 8z" fill="none" stroke={c} strokeLinejoin="round" strokeWidth={1.8} />
      <Path d="M9 8V6.5a3 3 0 0 1 6 0V8" fill="none" stroke={c} strokeLinecap="round" strokeWidth={1.8} />
    </>
  ),
  bell: (c) => (
    <>
      <Path
        d="M18 8a6 6 0 1 0-12 0c0 7-3 8-3 8h18s-3-1-3-8"
        fill="none"
        stroke={c}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={1.8}
      />
      <Path d="M10.3 20a2 2 0 0 0 3.4 0" fill="none" stroke={c} strokeLinecap="round" strokeWidth={1.8} />
    </>
  ),
  check: (c) => (
    <Polyline
      fill="none"
      points="5 12.5 10 17.5 19 7.5"
      stroke={c}
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2.2}
    />
  ),
  chevronRight: (c) => (
    <Polyline
      fill="none"
      points="9 6 15 12 9 18"
      stroke={c}
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
    />
  ),
  clipboard: (c) => (
    <>
      <Rect fill="none" height={15} rx={2} stroke={c} strokeWidth={1.8} width={14} x={5} y={5} />
      <Path d="M9 5V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v1" fill="none" stroke={c} strokeWidth={1.8} />
      <Line stroke={c} strokeLinecap="round" strokeWidth={1.6} x1={9} x2={15} y1={11} y2={11} />
      <Line stroke={c} strokeLinecap="round" strokeWidth={1.6} x1={9} x2={13} y1={15} y2={15} />
    </>
  ),
  clock: (c) => (
    <>
      <Circle cx={12} cy={12} fill="none" r={9} stroke={c} strokeWidth={1.8} />
      <Polyline
        fill="none"
        points="12 7.5 12 12 15 14"
        stroke={c}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={1.8}
      />
    </>
  ),
  copy: (c) => (
    <>
      <Rect fill="none" height={12} rx={2} stroke={c} strokeWidth={1.8} width={11} x={9} y={9} />
      <Path
        d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1"
        fill="none"
        stroke={c}
        strokeLinecap="round"
        strokeWidth={1.8}
      />
    </>
  ),
  externalLink: (c) => (
    <>
      <Path
        d="M14 4h6v6M10 14L20 4M18 13v5a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h5"
        fill="none"
        stroke={c}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={1.8}
      />
    </>
  ),
  lock: (c) => (
    <>
      <Rect fill="none" height={10} rx={2} stroke={c} strokeWidth={1.8} width={14} x={5} y={11} />
      <Path d="M8 11V8a4 4 0 0 1 8 0v3" fill="none" stroke={c} strokeLinecap="round" strokeWidth={1.8} />
    </>
  ),
  plus: (c) => (
    <>
      <Line stroke={c} strokeLinecap="round" strokeWidth={2.2} x1={12} x2={12} y1={5} y2={19} />
      <Line stroke={c} strokeLinecap="round" strokeWidth={2.2} x1={5} x2={19} y1={12} y2={12} />
    </>
  ),
  shield: (c) => (
    <>
      <Path
        d="M12 3l7 3v5c0 4.5-3 8.2-7 10-4-1.8-7-5.5-7-10V6l7-3z"
        fill="none"
        stroke={c}
        strokeLinejoin="round"
        strokeWidth={1.8}
      />
      <Polyline
        fill="none"
        points="9 12 11.2 14.2 15.5 9.8"
        stroke={c}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={1.8}
      />
    </>
  ),
  store: (c) => (
    <>
      <Path d="M4 9l1.5-5h13L20 9" fill="none" stroke={c} strokeLinejoin="round" strokeWidth={1.8} />
      <Path d="M4 9a3 3 0 0 0 5.3 1.8A3 3 0 0 0 14.7 10.8 3 3 0 0 0 20 9" fill="none" stroke={c} strokeWidth={1.8} />
      <Path d="M6 12v8h12v-8" fill="none" stroke={c} strokeLinejoin="round" strokeWidth={1.8} />
    </>
  ),
  tag: (c) => (
    <>
      <Path d="M4 11V5a1 1 0 0 1 1-1h6l9 9-7 7-9-9z" fill="none" stroke={c} strokeLinejoin="round" strokeWidth={1.8} />
      <Circle cx={8.5} cy={8.5} fill={c} r={1.2} />
    </>
  ),
  wallet: (c) => (
    <>
      <Rect fill="none" height={14} rx={2.5} stroke={c} strokeWidth={1.8} width={18} x={3} y={6} />
      <Path d="M16 13h5" fill="none" stroke={c} strokeLinecap="round" strokeWidth={1.8} />
      <Circle cx={16} cy={13} fill={c} r={1} />
    </>
  ),
  xCircle: (c) => (
    <>
      <Circle cx={12} cy={12} fill="none" r={9} stroke={c} strokeWidth={1.8} />
      <Line stroke={c} strokeLinecap="round" strokeWidth={1.8} x1={9} x2={15} y1={9} y2={15} />
      <Line stroke={c} strokeLinecap="round" strokeWidth={1.8} x1={15} x2={9} y1={9} y2={15} />
    </>
  ),
}

export function AppIcon({ color, name, size = 20 }: { color: ColorValue; name: AppIconName; size?: number }) {
  return (
    <Svg height={size} viewBox="0 0 24 24" width={size}>
      {icons[name](color)}
    </Svg>
  )
}
