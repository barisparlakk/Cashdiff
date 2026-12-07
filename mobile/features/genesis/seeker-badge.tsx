import { Text, View } from 'react-native'
import { t } from '@/constants/copy'
import { useGenesis } from './use-genesis'

/** "Seeker Genesis #77" when the payout wallet holds a Seeker Genesis Token; nothing otherwise. */
export function SeekerBadge({ wallet }: { wallet: string | null | undefined }) {
  const { data } = useGenesis(wallet)
  if (!data?.holds) return null
  return (
    <View
      accessibilityLabel={t.genesis.hint}
      style={{
        alignSelf: 'flex-start',
        backgroundColor: '#111111',
        borderRadius: 12,
        paddingHorizontal: 10,
        paddingVertical: 4,
      }}
    >
      <Text style={{ color: '#ffffff', fontSize: 13, fontWeight: '700' }}>
        {t.genesis.badge.replace('{n}', data.memberNumber)}
      </Text>
    </View>
  )
}
