// The CashDiff brand on the phone (docs/PRODUCT.md, "Brand"): navy screens, yellow for the one
// number that matters, white text, Outfit Bold for the wordmark and headings. The same tokens as
// the web app's dark mode (web/app/globals.css), so the app and the dashboard look like one product.
import { StyleSheet } from 'react-native'

export const colors = {
  navy: '#0b1f3a',
  navyDeep: '#071528',
  card: '#13294a',
  cardRaised: '#1a3459',
  line: 'rgba(255, 255, 255, 0.12)',
  yellow: '#f5c518',
  yellowSoft: 'rgba(245, 197, 24, 0.14)',
  white: '#ffffff',
  text: '#ffffff',
  muted: '#a9b6c8',
  faint: '#6f819b',
  up: '#4ade80',
  upSoft: 'rgba(74, 222, 128, 0.14)',
  down: '#f87171',
  downSoft: 'rgba(248, 113, 113, 0.14)',
} as const

/** Outfit Bold, bundled by the expo-font plugin (app.json). Headings and big numbers only. */
export const brandFont = 'Outfit-Bold'

export const ui = StyleSheet.create({
  screen: { backgroundColor: colors.navy, flex: 1 },
  content: { gap: 14, paddingBottom: 32, paddingHorizontal: 16, paddingTop: 12 },
  card: {
    backgroundColor: colors.card,
    borderColor: colors.line,
    borderRadius: 20,
    borderWidth: 1,
    gap: 10,
    padding: 18,
  },
  /** The yellow card: the one number a screen is about. */
  hero: { backgroundColor: colors.yellow, borderRadius: 20, gap: 6, padding: 20 },
  heroLabel: { color: colors.navy, fontSize: 14, fontWeight: '600', opacity: 0.75 },
  heroValue: { color: colors.navy, fontFamily: brandFont, fontSize: 38, letterSpacing: -0.5 },
  heroNote: { color: colors.navy, fontSize: 13, opacity: 0.8 },
  h1: { color: colors.text, fontFamily: brandFont, fontSize: 28, letterSpacing: -0.4 },
  h2: { color: colors.text, fontFamily: brandFont, fontSize: 20, letterSpacing: -0.2 },
  h3: { color: colors.text, fontSize: 16, fontWeight: '700' },
  big: { color: colors.text, fontFamily: brandFont, fontSize: 32, letterSpacing: -0.4 },
  text: { color: colors.text, fontSize: 15 },
  strong: { color: colors.text, fontSize: 15, fontWeight: '700' },
  muted: { color: colors.muted, fontSize: 14 },
  small: { color: colors.muted, fontSize: 12 },
  // No textTransform: Android upper-cases without Turkish rules, so "İadeler" would become "IADELER".
  label: { color: colors.muted, fontSize: 13, fontWeight: '700', letterSpacing: 0.2 },
  link: { color: colors.yellow, fontSize: 15, fontWeight: '600' },
  danger: { color: colors.down, fontSize: 14 },
  success: { color: colors.up, fontSize: 14 },
  row: { alignItems: 'center', flexDirection: 'row', gap: 8, justifyContent: 'space-between' },
  divider: { backgroundColor: colors.line, height: 1, marginVertical: 2 },
  input: {
    backgroundColor: colors.navyDeep,
    borderColor: colors.line,
    borderRadius: 12,
    borderWidth: 1,
    color: colors.text,
    fontSize: 16,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
})
