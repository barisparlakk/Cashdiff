// The Purchases tab: the user's protected purchases. Tapping one opens its Product screen.
import { useFocusEffect, useRouter } from 'expo-router'
import { useCallback, useState } from 'react'
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, Text, View } from 'react-native'
import { AppButton } from '@/components/app-button'
import { EmptyState } from '@/components/empty-state'
import { appStyles } from '@/constants/app-styles'
import { t } from '@/constants/copy'
import { formatUsdc } from '@/features/refunds/refunds-logic'
import { formatKurus } from '@/features/track/track-url'
import { Purchase } from './product-api'
import { usePurchases } from './use-product'

export function PurchasesFeature({ userId }: { userId: string | null }) {
  const router = useRouter()
  const purchases = usePurchases(userId)
  const [refreshing, setRefreshing] = useState(false)
  const { refetch } = purchases

  useFocusEffect(
    useCallback(() => {
      if (userId) void refetch()
    }, [userId, refetch]),
  )

  // Barış's share-to-track entry point stays on this tab (INTERFACES §15).
  const track = <AppButton onPress={() => router.push('/track')} title={t.track.openTrack} />

  if (!userId) {
    return (
      <View style={[appStyles.stack, { paddingVertical: 16 }]}>
        <EmptyState title={t.purchases.empty} hint={t.purchases.signInHint} />
        {track}
      </View>
    )
  }

  const list = purchases.data ?? []
  return (
    <ScrollView
      contentContainerStyle={[appStyles.stack, { gap: 12, paddingVertical: 16 }]}
      refreshControl={
        <RefreshControl
          onRefresh={async () => {
            setRefreshing(true)
            await refetch()
            setRefreshing(false)
          }}
          refreshing={refreshing}
        />
      }
    >
      {track}
      {purchases.isPending ? (
        <ActivityIndicator />
      ) : purchases.isError ? (
        <Text style={appStyles.textDanger}>{t.purchases.readFailed}</Text>
      ) : list.length === 0 ? (
        <EmptyState title={t.purchases.empty} hint={t.purchases.hint} />
      ) : (
        list.map((p) => (
          <PurchaseRow
            key={p.policyId}
            onPress={() => router.push({ pathname: '/product/[id]', params: { id: p.policyId } })}
            purchase={p}
          />
        ))
      )}
    </ScrollView>
  )
}

function PurchaseRow({ onPress, purchase: p }: { onPress: () => void; purchase: Purchase }) {
  const status = t.purchases.status[p.status]
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [appStyles.card, appStyles.stack, { opacity: pressed ? 0.7 : 1, padding: 12 }]}
    >
      <Text numberOfLines={2} style={{ fontWeight: '600' }}>
        {p.title ?? t.product.title}
      </Text>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
        <Text style={{ color: '#555555' }}>
          {t.purchases.paidPrice.replace('{price}', formatKurus(p.purchasePrice))}
        </Text>
        <Text style={p.status === 'active' || p.status === 'paid' ? appStyles.textSuccess : { color: '#555555' }}>
          {status}
        </Text>
      </View>
      {p.paidUsdc !== null ? (
        <Text style={appStyles.textSuccess}>{t.purchases.paidUsdc.replace('{amount}', formatUsdc(p.paidUsdc))}</Text>
      ) : p.status === 'active' ? (
        <Text style={{ color: '#555555' }}>{t.purchases.until.replace('{date}', localDate(p.expiresAt))}</Text>
      ) : null}
    </Pressable>
  )
}

function localDate(at: string): string {
  const d = new Date(at)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()}`
}
