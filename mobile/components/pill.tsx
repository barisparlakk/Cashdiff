import { Text, View } from 'react-native'
import { useTheme } from '@/features/theme/theme-provider'

export type PillTone = 'yellow' | 'up' | 'down' | 'muted'

/** A rounded status chip with a dot: "● İade ödendi". */
export function Pill({ label, tone = 'muted' }: { label: string; tone?: PillTone }) {
  const { colors } = useTheme()
  const tones: Record<PillTone, { bg: string; fg: string }> = {
    yellow: { bg: colors.accent, fg: colors.accentText },
    up: { bg: colors.upSoft, fg: colors.up },
    down: { bg: colors.downSoft, fg: colors.down },
    muted: { bg: colors.surfaceSubtle, fg: colors.muted },
  }
  const c = tones[tone]
  return (
    <View
      style={{
        alignItems: 'center',
        alignSelf: 'flex-start',
        backgroundColor: c.bg,
        borderColor: tone === 'muted' ? colors.line : 'transparent',
        borderRadius: 999,
        borderWidth: tone === 'muted' ? 1 : 0,
        flexDirection: 'row',
        gap: 6,
        paddingHorizontal: 10,
        paddingVertical: 4,
      }}
    >
      <View style={{ backgroundColor: c.fg, borderRadius: 3, height: 6, width: 6 }} />
      <Text style={{ color: c.fg, fontSize: 12, fontWeight: '700' }}>{label}</Text>
    </View>
  )
}
