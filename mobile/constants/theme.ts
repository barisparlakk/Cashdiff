// The CashDiff brand on the phone (docs/PRODUCT.md, "Brand"): navy, yellow, crisp white/paper
// surfaces, and Outfit Bold for the wordmark and headings. Mirrors web/app/globals.css in both
// light and dark themes so every surface maintains readable contrast.
import { StyleSheet } from 'react-native'
import type { ResolvedTheme } from '@/features/theme/theme-logic'

export interface ThemeColors {
  mode: ResolvedTheme
  navy: string
  navyDeep: string
  yellow: string
  yellowSoft: string
  white: string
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
  accentSoft: string
  accentEmphasis: string
  accentLine: string
  accentChip: string
  link: string
  text: string
  muted: string
  faint: string
  up: string
  upSoft: string
  down: string
  downSoft: string
  chartTry: string
  chartUsd: string
  usdText: string
  tabActive: string
  tabInactive: string
  badgeBg: string
  badgeBorder: string
  badgeText: string
}

export const darkColors: ThemeColors = {
  mode: 'dark',
  navy: '#0b1f3a',
  navyDeep: '#071528',
  yellow: '#f5c518',
  yellowSoft: 'rgba(245, 197, 24, 0.14)',
  white: '#ffffff',
  bg: '#0b1f3a',
  surface: '#13294a',
  surfaceRaised: '#1a3459',
  surfaceSubtle: '#071528',
  headerBg: '#0b1f3a',
  tabBarBg: '#071528',
  line: 'rgba(255, 255, 255, 0.12)',
  lineStrong: 'rgba(255, 255, 255, 0.26)',
  accent: '#f5c518',
  accentText: '#0b1f3a',
  accentSoft: 'rgba(245, 197, 24, 0.14)',
  accentEmphasis: '#f5c518',
  accentLine: 'rgba(11, 31, 58, 0.14)',
  accentChip: 'rgba(11, 31, 58, 0.10)',
  link: '#f5c518',
  text: '#ffffff',
  muted: '#a9b6c8',
  faint: '#7b8ea8',
  up: '#4ade80',
  upSoft: 'rgba(74, 222, 128, 0.16)',
  down: '#f87171',
  downSoft: 'rgba(248, 113, 113, 0.16)',
  chartTry: '#f87171',
  chartUsd: '#f5c518',
  usdText: '#f5c518',
  tabActive: '#f5c518',
  tabInactive: '#a9b6c8',
  badgeBg: '#0b1f3a',
  badgeBorder: '#f5c518',
  badgeText: '#f5c518',
}

export const lightColors: ThemeColors = {
  mode: 'light',
  navy: '#0b1f3a',
  navyDeep: '#eef2f7',
  yellow: '#f5c518',
  yellowSoft: 'rgba(245, 197, 24, 0.22)',
  white: '#ffffff',
  bg: '#f4f6f9',
  surface: '#ffffff',
  surfaceRaised: '#e9eef5',
  surfaceSubtle: '#eef2f7',
  headerBg: '#ffffff',
  tabBarBg: '#ffffff',
  line: 'rgba(11, 31, 58, 0.10)',
  lineStrong: 'rgba(11, 31, 58, 0.26)',
  accent: '#f5c518',
  accentText: '#0b1f3a',
  accentSoft: 'rgba(245, 197, 24, 0.22)',
  accentEmphasis: '#0b1f3a',
  accentLine: 'rgba(11, 31, 58, 0.14)',
  accentChip: 'rgba(11, 31, 58, 0.10)',
  link: '#134280',
  text: '#0b1f3a',
  muted: '#475870',
  faint: '#6b7c93',
  up: '#15803d',
  upSoft: 'rgba(21, 128, 61, 0.12)',
  down: '#b91c1c',
  downSoft: 'rgba(185, 28, 28, 0.11)',
  chartTry: '#dc2626',
  chartUsd: '#c28100',
  usdText: '#8f5f00',
  tabActive: '#0b1f3a',
  tabInactive: '#5c6e85',
  badgeBg: '#0b1f3a',
  badgeBorder: '#f5c518',
  badgeText: '#f5c518',
}

export function getColors(resolved: ResolvedTheme): ThemeColors {
  return resolved === 'light' ? lightColors : darkColors
}

/** Outfit Bold, bundled by the expo-font plugin (app.json). Headings and big numbers only. */
export const brandFont = 'Outfit-Bold'

export function createUi(c: ThemeColors) {
  return StyleSheet.create({
    screen: { backgroundColor: c.bg, flex: 1 },
    content: { gap: 16, paddingBottom: 36, paddingHorizontal: 16, paddingTop: 16 },
    card: {
      backgroundColor: c.surface,
      borderColor: c.line,
      borderRadius: 20,
      borderWidth: 1,
      gap: 14,
      padding: 18,
    },
    /** The yellow card: the one number a screen is about. */
    hero: { backgroundColor: c.accent, borderRadius: 22, gap: 8, padding: 20 },
    heroLabel: { color: c.accentText, fontSize: 13, fontWeight: '700', letterSpacing: 0.15, opacity: 0.78 },
    heroValue: {
      color: c.accentText,
      fontFamily: brandFont,
      fontSize: 38,
      fontVariant: ['tabular-nums'],
      letterSpacing: -0.8,
      lineHeight: 44,
    },
    heroNote: { color: c.accentText, fontSize: 13, fontWeight: '600', lineHeight: 19, opacity: 0.86 },
    h1: { color: c.text, fontFamily: brandFont, fontSize: 26, letterSpacing: -0.45, lineHeight: 32 },
    h2: { color: c.text, fontFamily: brandFont, fontSize: 20, letterSpacing: -0.25, lineHeight: 25 },
    h3: { color: c.text, fontSize: 16, fontWeight: '700', lineHeight: 21 },
    big: { color: c.text, fontFamily: brandFont, fontSize: 32, fontVariant: ['tabular-nums'], letterSpacing: -0.4 },
    amount: {
      color: c.text,
      fontFamily: brandFont,
      fontSize: 17,
      fontVariant: ['tabular-nums'],
      letterSpacing: -0.2,
      lineHeight: 22,
    },
    text: { color: c.text, fontSize: 15, lineHeight: 21 },
    strong: { color: c.text, fontSize: 15, fontWeight: '700', lineHeight: 21 },
    muted: { color: c.muted, fontSize: 14, lineHeight: 20 },
    small: { color: c.muted, fontSize: 12, lineHeight: 17 },
    // No textTransform: Android upper-cases without Turkish rules, so "İadeler" would become "IADELER".
    label: { color: c.muted, fontSize: 13, fontWeight: '700', letterSpacing: 0.15, lineHeight: 18 },
    link: { color: c.link, fontSize: 14, fontWeight: '600' },
    danger: { color: c.down, fontSize: 14, lineHeight: 20 },
    success: { color: c.up, fontSize: 14, lineHeight: 20 },
    row: { alignItems: 'center', flexDirection: 'row', gap: 10, justifyContent: 'space-between' },
    sectionRow: {
      alignItems: 'center',
      flexDirection: 'row',
      gap: 10,
      justifyContent: 'space-between',
      paddingHorizontal: 2,
    },
    countBadge: {
      alignItems: 'center',
      backgroundColor: c.surfaceRaised,
      borderColor: c.line,
      borderRadius: 999,
      borderWidth: 1,
      minWidth: 26,
      paddingHorizontal: 8,
      paddingVertical: 2,
    },
    countText: {
      color: c.muted,
      fontSize: 12,
      fontVariant: ['tabular-nums'],
      fontWeight: '700',
    },
    divider: { backgroundColor: c.line, height: 1, marginVertical: 2 },
    input: {
      backgroundColor: c.surfaceSubtle,
      borderColor: c.lineStrong,
      borderRadius: 14,
      borderWidth: 1,
      color: c.text,
      fontSize: 16,
      paddingHorizontal: 14,
      paddingVertical: 13,
    },
    iconTile: {
      alignItems: 'center',
      backgroundColor: c.surfaceRaised,
      borderRadius: 13,
      height: 42,
      justifyContent: 'center',
      width: 42,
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
