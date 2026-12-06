import { SafeAreaView } from 'react-native-safe-area-context'
import { EmptyState } from '@/components/empty-state'
import { appStyles } from '@/constants/app-styles'
import { t } from '@/constants/copy'

// Refunds: payouts from Supabase and "what your refund is really worth" (Selim, by Dec 9).
export default function RefundsScreen() {
  return (
    <SafeAreaView edges={['bottom']} style={[appStyles.screen, { paddingTop: 16 }]}>
      <EmptyState title={t.refunds.empty} hint={t.refunds.hint} />
    </SafeAreaView>
  )
}
