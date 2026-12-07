import type { ColorValue } from 'react-native'
import Svg, { Circle, Path } from 'react-native-svg'

// Line icons for the tab bar, drawn here so the app needs no icon font.
const paths = {
  // A shopping bag.
  purchases: (c: ColorValue) => (
    <>
      <Path d="M5 8h14l-1 12H6L5 8z" fill="none" stroke={c} strokeLinejoin="round" strokeWidth={1.8} />
      <Path d="M9 8V6.5a3 3 0 0 1 6 0V8" fill="none" stroke={c} strokeLinecap="round" strokeWidth={1.8} />
    </>
  ),
  // A coin with the brand's dropped triangle.
  refunds: (c: ColorValue) => (
    <>
      <Circle cx={12} cy={12} fill="none" r={8.5} stroke={c} strokeWidth={1.8} />
      <Path d="M9 10h6l-3 5z" fill={c} />
    </>
  ),
  // A slider control.
  settings: (c: ColorValue) => (
    <>
      <Path d="M4 7h10M18 7h2M4 17h2M10 17h10" fill="none" stroke={c} strokeLinecap="round" strokeWidth={1.8} />
      <Circle cx={16} cy={7} fill="none" r={2} stroke={c} strokeWidth={1.8} />
      <Circle cx={8} cy={17} fill="none" r={2} stroke={c} strokeWidth={1.8} />
    </>
  ),
}

export function TabIcon({ color, name, size = 24 }: { color: ColorValue; name: keyof typeof paths; size?: number }) {
  return (
    <Svg height={size} viewBox="0 0 24 24" width={size}>
      {paths[name](color)}
    </Svg>
  )
}
