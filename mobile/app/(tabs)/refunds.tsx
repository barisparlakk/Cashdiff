import { View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { EmptyState } from '@/components/empty-state'
import { t } from '@/constants/copy'
import { RefundsFeature } from '@/features/refunds/refunds-feature'
import { useTheme } from '@/features/theme/theme-provider'
import { supabase, useSession } from '@/utils/supabase'

// Refunds: payouts from Supabase, the wallet's USDC and "what your refund is really worth" (§15, #107).
export default function RefundsScreen() {
  const session = useSession()
  const { ui } = useTheme()
  return (
    <SafeAreaView edges={['bottom']} style={ui.screen}>
      {!supabase ? (
        <View style={ui.content}>
          <EmptyState title={t.refunds.title} hint={t.refunds.notConfigured} />
        </View>
      ) : session === undefined ? null : (
        <RefundsFeature userId={session?.user.id ?? null} />
      )}
    </SafeAreaView>
  )
}
