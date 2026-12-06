import { SafeAreaView } from 'react-native-safe-area-context'
import { EmptyState } from '@/components/empty-state'
import { appStyles } from '@/constants/app-styles'
import { t } from '@/constants/copy'

// Purchases: tracked products. Barış's share-to-track flow (INTERFACES §15) fills this in.
export default function PurchasesScreen() {
  return (
    <SafeAreaView edges={['bottom']} style={[appStyles.screen, { paddingTop: 16 }]}>
      <EmptyState title={t.purchases.empty} hint={t.purchases.hint} />
    </SafeAreaView>
  )
}
