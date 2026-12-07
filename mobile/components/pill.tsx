import { Text, View } from 'react-native'
import { colors } from '@/constants/theme'

export type PillTone = 'yellow' | 'up' | 'down' | 'muted'

const tones: Record<PillTone, { bg: string; fg: string }> = {
  yellow: { bg: colors.yellow, fg: colors.navy },
  up: { bg: colors.upSoft, fg: colors.up },
  down: { bg: colors.downSoft, fg: colors.down },
  muted: { bg: colors.line, fg: colors.muted },
}

/** A rounded status chip with a dot: "● İade ödendi". */
export function Pill({ label, tone = 'muted' }: { label: string; tone?: PillTone }) {
  const c = tones[tone]
  return (
    <View
      style={{
        alignItems: 'center',
        alignSelf: 'flex-start',
        backgroundColor: c.bg,
        borderRadius: 999,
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
