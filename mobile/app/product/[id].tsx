import { Stack, useLocalSearchParams } from 'expo-router'
import { SafeAreaView } from 'react-native-safe-area-context'
import { t } from '@/constants/copy'
import { ProductFeature } from '@/features/product/product-feature'
import { useTheme } from '@/features/theme/theme-provider'

// Product: one protected purchase in lira and in dollars (INTERFACES §15). Opened from Purchases.
export default function ProductScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const { ui } = useTheme()
  return (
    <SafeAreaView edges={['bottom']} style={ui.screen}>
      <Stack.Screen options={{ title: t.product.title }} />
      <ProductFeature policyId={id} />
    </SafeAreaView>
  )
}
