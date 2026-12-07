import { View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { EmptyState } from '@/components/empty-state'
import { ui } from '@/constants/theme'
import { t } from '@/constants/copy'
import { RefundsFeature } from '@/features/refunds/refunds-feature'
import { supabase, useSession } from '@/utils/supabase'

// Refunds: payouts from Supabase, the wallet's USDC and "what your refund is really worth" (§15, #107).
export default function RefundsScreen() {
  const session = useSession()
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
