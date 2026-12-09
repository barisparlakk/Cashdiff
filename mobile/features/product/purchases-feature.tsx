// The Purchases tab: the user's protected purchases. Tapping one opens its Product screen.
// Before sign-in, and while there are no purchases yet, it shows what CashDiff watches (#127).
import { useFocusEffect, useRouter } from 'expo-router'
import { useCallback, useState } from 'react'
import { ActivityIndicator, Linking, Pressable, RefreshControl, ScrollView, Text, View } from 'react-native'
import { AppButton } from '@/components/app-button'
import { EmptyState } from '@/components/empty-state'
import { Pill, PillTone } from '@/components/pill'
import { t } from '@/constants/copy'
import { colors, ui } from '@/constants/theme'
import { formatUsdc } from '@/features/refunds/refunds-logic'
import { formatKurus } from '@/features/track/track-url'
import { Purchase } from './product-api'
import { usePurchases } from './use-product'
import { WatchedList } from './watched-feature'

/** The demo store, through CashDiff's affiliate link. */
export const DEMO_STORE_URL = 'https://demo.cashdiff.com/?aff=cashdiff'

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

  // Barış's share-to-track entry point stays on this tab (INTERFACES §15). The demo starts by buying
  // in the demo store through CashDiff's link (?aff=cashdiff), so the purchase check can see the
  // sale; its order page links back here with everything filled in (#127).
  const track = (
    <>
      <AppButton onPress={() => void Linking.openURL(DEMO_STORE_URL)} title={t.track.buyDemo} />
      <AppButton kind="secondary" onPress={() => router.push('/track')} title={t.track.openTrack} />
    </>
  )

  if (!userId) {
    return (
      <ScrollView contentContainerStyle={ui.content}>
        <EmptyState title={t.purchases.empty} hint={t.purchases.signInHint} />
        {track}
        <WatchedList />
      </ScrollView>
    )
  }

  const list = purchases.data ?? []
  return (
    <ScrollView
      contentContainerStyle={ui.content}
      refreshControl={
        <RefreshControl
          onRefresh={async () => {
            setRefreshing(true)
            await refetch()
            setRefreshing(false)
          }}
          refreshing={refreshing}
          colors={[colors.navy]}
          progressBackgroundColor={colors.yellow}
          tintColor={colors.yellow}
        />
      }
    >
      {track}
      {purchases.isPending ? (
        <ActivityIndicator color={colors.yellow} />
      ) : purchases.isError ? (
        <Text style={ui.danger}>{t.purchases.readFailed}</Text>
      ) : list.length === 0 ? (
        <>
          <EmptyState title={t.purchases.empty} hint={t.purchases.hint} />
          <WatchedList />
        </>
      ) : (
        <>
          <Text style={[ui.label, { marginTop: 6 }]}>{t.purchases.title}</Text>
          {list.map((p) => (
            <PurchaseRow
              key={p.policyId}
              onPress={() => router.push({ pathname: '/product/[id]', params: { id: p.policyId } })}
              purchase={p}
            />
          ))}
        </>
      )}
    </ScrollView>
  )
}

const tone: Record<Purchase['status'], PillTone> = {
  pending: 'muted',
  active: 'up',
  paid: 'yellow',
  expired: 'muted',
  cancelled: 'muted',
}

function PurchaseRow({ onPress, purchase: p }: { onPress: () => void; purchase: Purchase }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [ui.card, pressed && { backgroundColor: colors.cardRaised }]}
    >
      <View style={[ui.row, { alignItems: 'flex-start' }]}>
        <Text numberOfLines={2} style={[ui.h3, { flex: 1 }]}>
          {p.title ?? t.product.title}
        </Text>
        <Text importantForAccessibility="no" style={{ color: colors.muted, fontSize: 22, lineHeight: 22 }}>
          ›
        </Text>
      </View>
      <View style={ui.row}>
        <Text style={ui.muted}>{t.purchases.paidPrice.replace('{price}', formatKurus(p.purchasePrice))}</Text>
        <Pill label={t.purchases.status[p.status]} tone={tone[p.status]} />
      </View>
      {p.paidUsdc !== null ? (
        <>
          <View style={ui.divider} />
          <Text style={[ui.strong, { color: colors.yellow }]}>
            {t.purchases.paidUsdc.replace('{amount}', formatUsdc(p.paidUsdc))}
          </Text>
        </>
      ) : p.status === 'active' ? (
        <Text style={ui.small}>{t.purchases.until.replace('{date}', localDate(p.expiresAt))}</Text>
      ) : null}
    </Pressable>
  )
}

function localDate(at: string): string {
  const d = new Date(at)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()}`
}
