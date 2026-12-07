import { View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { EmptyState } from '@/components/empty-state'
import { ui } from '@/constants/theme'
import { t } from '@/constants/copy'
import { PurchasesFeature } from '@/features/product/purchases-feature'
import { supabase, useSession } from '@/utils/supabase'

// Purchases: protected purchases, filled by Barış's share-to-track flow (INTERFACES §15).
export default function PurchasesScreen() {
  const session = useSession()
  return (
    <SafeAreaView edges={['bottom']} style={ui.screen}>
      {!supabase ? (
        <View style={ui.content}>
          <EmptyState title={t.purchases.title} hint={t.refunds.notConfigured} />
        </View>
      ) : session === undefined ? null : (
        <PurchasesFeature userId={session?.user.id ?? null} />
      )}
    </SafeAreaView>
  )
}
