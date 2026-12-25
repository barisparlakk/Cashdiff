// The CashDiff look on the phone: white screens, ink text and buttons, hairline rows, and yellow
// only for refund money. Dark is the same on night blue. Mirrors the website's tokens.
import { StyleSheet } from 'react-native'
import type { ResolvedTheme } from '@/features/theme/theme-logic'

export interface ThemeColors {
  mode: ResolvedTheme
  navy: string
  yellow: string
  yellowSoft: string
  white: string
  paid: string
  bg: string
  surface: string
  surfaceRaised: string
  surfaceSubtle: string
  headerBg: string
  tabBarBg: string
  line: string
  lineStrong: string
  accent: string
  accentText: string
  link: string
  text: string
  muted: string
  faint: string
  up: string
  down: string
  downSoft: string
  chartTry: string
  chartUsd: string
  tabActive: string
  tabInactive: string
}

export const darkColors: ThemeColors = {
  mode: 'dark',
  navy: '#0f1b2d',
  yellow: '#f5c242',
  yellowSoft: 'rgba(245, 194, 66, 0.18)',
  white: '#ffffff',
  paid: '#f5c242',
  bg: '#0e1a2c',
  surface: '#0e1a2c',
  surfaceRaised: '#1e2d47',
  surfaceSubtle: '#16243a',
  headerBg: '#0e1a2c',
  tabBarBg: '#0e1a2c',
  line: '#2a3a54',
  lineStrong: '#62738f',
  accent: '#ffffff',
  accentText: '#0f1b2d',
  link: '#ffffff',
  text: '#ffffff',
  muted: '#a9b7ca',
  faint: '#8a9ab2',
  up: '#3fb67f',
  down: '#ff9a92',
  downSoft: 'rgba(255, 154, 146, 0.14)',
  // The chart hint names these two hues (red is lira, yellow is dollar).
  chartTry: '#ff8a80',
  chartUsd: '#f5c242',
  tabActive: '#ffffff',
  tabInactive: '#a9b7ca',
}

export const lightColors: ThemeColors = {
  mode: 'light',
  navy: '#0f1b2d',
  yellow: '#f5c242',
  yellowSoft: '#fbe9b7',
  white: '#ffffff',
  paid: '#e0a400',
  bg: '#ffffff',
  surface: '#ffffff',
  surfaceRaised: '#edf0f3',
  surfaceSubtle: '#f4f5f7',
  headerBg: '#ffffff',
  tabBarBg: '#ffffff',
  line: '#d6dbe1',
  lineStrong: '#8793a3',
  accent: '#0f1b2d',
  accentText: '#ffffff',
  link: '#0f1b2d',
  text: '#0f1b2d',
  muted: '#4a586b',
  faint: '#5b6879',
  up: '#1f8a5b',
  down: '#b3261e',
  downSoft: '#fbeceb',
  chartTry: '#b3261e',
  chartUsd: '#a87800',
  tabActive: '#0f1b2d',
  tabInactive: '#4a586b',
}

export function getColors(resolved: ResolvedTheme): ThemeColors {
  return resolved === 'light' ? lightColors : darkColors
}

/** Outfit Bold, bundled by the expo-font plugin (app.json). The wordmark only. */
export const brandFont = 'Outfit-Bold'

/** CashDiff Sans, one file per weight. On Android the family name is the file name. */
export const fonts = {
  regular: 'CashDiffSans-Regular',
  medium: 'CashDiffSans-Medium',
  semibold: 'CashDiffSans-SemiBold',
}

export const radii = { tile: 12, inner: 12, button: 13, pill: 999 }

export function createUi(c: ThemeColors) {
  return StyleSheet.create({
    screen: { backgroundColor: c.bg, flex: 1 },
    content: { gap: 28, paddingBottom: 40, paddingHorizontal: 24, paddingTop: 16 },
    // A section, not a box: spacing and hairlines separate things.
    card: { gap: 14 },
    hero: { gap: 6 },
    heroTitle: { color: c.text, fontFamily: fonts.medium, fontSize: 34, letterSpacing: -1.2, lineHeight: 42 },
    heroLabel: { color: c.muted, fontFamily: fonts.regular, fontSize: 16, lineHeight: 22 },
    heroValue: { color: c.text, fontFamily: fonts.medium, fontSize: 64, letterSpacing: -3, lineHeight: 80 },
    heroNote: { color: c.muted, fontFamily: fonts.regular, fontSize: 15, lineHeight: 21 },
    h1: { color: c.text, fontFamily: fonts.medium, fontSize: 30, letterSpacing: -0.9, lineHeight: 37 },
    h2: { color: c.text, fontFamily: fonts.medium, fontSize: 22, letterSpacing: -0.4, lineHeight: 28 },
    h3: { color: c.text, fontFamily: fonts.semibold, fontSize: 17, letterSpacing: -0.2, lineHeight: 23 },
    big: { color: c.text, fontFamily: fonts.medium, fontSize: 32, letterSpacing: -1, lineHeight: 40 },
    amount: { color: c.text, fontFamily: fonts.semibold, fontSize: 16, lineHeight: 22 },
    text: { color: c.text, fontFamily: fonts.regular, fontSize: 16, lineHeight: 23 },
    strong: { color: c.text, fontFamily: fonts.semibold, fontSize: 16, letterSpacing: -0.1, lineHeight: 22 },
    muted: { color: c.muted, fontFamily: fonts.regular, fontSize: 15, lineHeight: 22 },
    small: { color: c.muted, fontFamily: fonts.regular, fontSize: 13.5, lineHeight: 19 },
    // No textTransform: Android upper-cases without Turkish rules, so "İadeler" would become "IADELER".
    label: { color: c.muted, fontFamily: fonts.medium, fontSize: 14, lineHeight: 19 },
    link: { color: c.link, fontFamily: fonts.medium, fontSize: 15, textDecorationLine: 'underline' },
    danger: { color: c.down, fontFamily: fonts.regular, fontSize: 15, lineHeight: 21 },
    success: { color: c.up, fontFamily: fonts.medium, fontSize: 15, lineHeight: 21 },
    row: { alignItems: 'center', flexDirection: 'row', gap: 12, justifyContent: 'space-between' },
    // A hairline row, and the line that closes a list of them.
    rule: { borderTopColor: c.line, borderTopWidth: 1, paddingVertical: 14 },
    list: { borderBottomColor: c.line, borderBottomWidth: 1 },
    // The one place yellow sits behind text: a refund amount.
    money: { backgroundColor: c.yellowSoft, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 13 },
    divider: { backgroundColor: c.line, height: 1 },
    segmentTrack: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    segment: {
      alignItems: 'center',
      backgroundColor: c.surfaceRaised,
      borderRadius: radii.pill,
      justifyContent: 'center',
      minHeight: 48,
      paddingHorizontal: 18,
      paddingVertical: 9,
    },
    segmentSelected: { backgroundColor: c.accent },
    segmentText: { color: c.text, fontFamily: fonts.medium, fontSize: 15, textAlign: 'center' },
    segmentTextSelected: { color: c.accentText },
    input: {
      borderColor: c.lineStrong,
      borderRadius: radii.inner,
      borderWidth: 1,
      color: c.text,
      fontFamily: fonts.regular,
      fontSize: 16,
      minHeight: 52,
      paddingHorizontal: 16,
      paddingVertical: 13,
    },
    // An input with its label inside the border.
    field: {
      borderColor: c.lineStrong,
      borderRadius: radii.inner,
      borderWidth: 1,
      paddingHorizontal: 16,
      paddingTop: 10,
    },
    fieldInput: {
      color: c.text,
      fontFamily: fonts.semibold,
      fontSize: 18,
      minHeight: 48,
      paddingHorizontal: 0,
      paddingVertical: 8,
    },
  })
}

export type AppUi = ReturnType<typeof createUi>

export const darkUi = createUi(darkColors)
export const lightUi = createUi(lightColors)

export function getUi(resolved: ResolvedTheme): AppUi {
  return resolved === 'light' ? lightUi : darkUi
}

/** Default dark tokens for non-reactive consumers. Prefer `useTheme()` in components. */
export const colors = darkColors
export const ui = darkUi
