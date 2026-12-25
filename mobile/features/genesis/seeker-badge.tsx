import { Text } from 'react-native'
import { t } from '@/constants/copy'
import { useTheme } from '@/features/theme/theme-provider'
import { useGenesis } from './use-genesis'

/** "Seeker Genesis #77" when the payout wallet holds a Seeker Genesis Token; nothing otherwise. */
export function SeekerBadge({ wallet }: { wallet: string | null | undefined }) {
  const { ui } = useTheme()
  const { data } = useGenesis(wallet)
  if (!data?.holds) return null
  return (
    <Text accessibilityLabel={t.genesis.hint} style={ui.small}>
      {t.genesis.badge.replace('{n}', data.memberNumber)}
    </Text>
  )
}
