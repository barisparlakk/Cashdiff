import { Text, View } from 'react-native'
import { t } from '@/constants/copy'
import { useTheme } from '@/features/theme/theme-provider'
import { useGenesis } from './use-genesis'

/** "Seeker Genesis #77" when the payout wallet holds a Seeker Genesis Token; nothing otherwise. */
export function SeekerBadge({ wallet }: { wallet: string | null | undefined }) {
  const { colors } = useTheme()
  const { data } = useGenesis(wallet)
  if (!data?.holds) return null
  return (
    <View
      accessibilityLabel={t.genesis.hint}
      style={{
        alignItems: 'center',
        alignSelf: 'flex-start',
        backgroundColor: colors.badgeBg,
        borderColor: colors.badgeBorder,
        borderRadius: 999,
        borderWidth: 1,
        flexDirection: 'row',
        gap: 6,
        paddingHorizontal: 10,
        paddingVertical: 4,
      }}
    >
      <View
        style={{
          borderLeftColor: 'transparent',
          borderLeftWidth: 4,
          borderRightColor: 'transparent',
          borderRightWidth: 4,
          borderTopColor: colors.badgeText,
          borderTopWidth: 7,
        }}
      />
      <Text style={{ color: colors.badgeText, fontSize: 13, fontWeight: '700' }}>
        {t.genesis.badge.replace('{n}', data.memberNumber)}
      </Text>
    </View>
  )
}
