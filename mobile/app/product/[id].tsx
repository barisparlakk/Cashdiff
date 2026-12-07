import { Stack, useLocalSearchParams } from 'expo-router'
import { SafeAreaView } from 'react-native-safe-area-context'
import { ui } from '@/constants/theme'
import { t } from '@/constants/copy'
import { ProductFeature } from '@/features/product/product-feature'

// Product: one protected purchase in lira and in dollars (INTERFACES §15). Opened from Purchases.
export default function ProductScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  return (
    <SafeAreaView edges={['bottom']} style={ui.screen}>
      <Stack.Screen options={{ title: t.product.title }} />
      <ProductFeature policyId={id} />
    </SafeAreaView>
  )
}
