// The Purchases tab (Home): direct Home identity and first-use guidance for guests, and a clear
// list of protected purchases with status and end date once signed in (#127, INTERFACES §15).
import { useFocusEffect, useRouter } from 'expo-router'
import { useCallback, useState } from 'react'
import { ActivityIndicator, Linking, Pressable, RefreshControl, ScrollView, Text, View } from 'react-native'
import { AppButton } from '@/components/app-button'
import { Pill, PillTone } from '@/components/pill'
import { t } from '@/constants/copy'
import { brandFont } from '@/constants/theme'
import { formatUsdc } from '@/features/refunds/refunds-logic'
import { useTheme } from '@/features/theme/theme-provider'
import { formatKurus } from '@/features/track/track-url'
import { Purchase } from './product-api'
import { usePurchases } from './use-product'
import { WatchedList } from './watched-feature'

/** The demo store, through CashDiff's affiliate link. */
export const DEMO_STORE_URL = 'https://demo.cashdiff.com/?aff=cashdiff'

export function PurchasesFeature({ userId }: { userId: string | null }) {
  const router = useRouter()
  const { colors, ui } = useTheme()
  const purchases = usePurchases(userId)
  const [refreshing, setRefreshing] = useState(false)
  const { refetch } = purchases

  useFocusEffect(
    useCallback(() => {
      if (userId) void refetch()
    }, [userId, refetch]),
  )

  if (!userId) {
    return (
      <ScrollView contentContainerStyle={ui.content}>
        <HomeGuideCard
          onProtect={() => router.push('/track')}
          onSignIn={() => router.navigate('/settings')}
          showSignIn
        />
        <DemoStoreCard />
        <WatchedList />
      </ScrollView>
    )
  }

  const list = purchases.data ?? []
  const activeCount = list.filter((p) => p.status === 'active' || p.status === 'pending').length
  const paidCount = list.filter((p) => p.status === 'paid').length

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
          colors={[colors.accentText]}
          progressBackgroundColor={colors.accent}
          tintColor={colors.accent}
        />
      }
    >
      {purchases.isPending ? (
        <>
          <AppButton onPress={() => router.push('/track')} title={t.track.openTrack} />
          <ActivityIndicator color={colors.accent} style={{ marginTop: 12 }} />
        </>
      ) : purchases.isError ? (
        <>
          <AppButton onPress={() => router.push('/track')} title={t.track.openTrack} />
          <View style={ui.card}>
            <Text style={ui.danger}>{t.purchases.readFailed}</Text>
          </View>
        </>
      ) : list.length === 0 ? (
        <>
          <HomeGuideCard emptyLabel={t.purchases.empty} onProtect={() => router.push('/track')} />
          <DemoStoreCard />
          <WatchedList />
        </>
      ) : (
        <>
          <View style={ui.card}>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <SummaryTile label={t.purchases.activeLabel} value={String(activeCount)} />
              <SummaryTile highlight={paidCount > 0} label={t.purchases.paidLabel} value={String(paidCount)} />
            </View>
            <AppButton onPress={() => router.push('/track')} title={t.track.openTrack} />
          </View>

          <View style={[ui.row, { marginTop: 4 }]}>
            <Text style={ui.label}>{t.purchases.sectionTitle}</Text>
            <Text style={ui.small}>{list.length}</Text>
          </View>

          {list.map((p) => (
            <PurchaseRow
              key={p.policyId}
              onPress={() => router.push({ pathname: '/product/[id]', params: { id: p.policyId } })}
              purchase={p}
            />
          ))}

          <DemoStoreCard />
        </>
      )}
    </ScrollView>
  )
}

function HomeGuideCard({
  emptyLabel,
  onProtect,
  onSignIn,
  showSignIn,
}: {
  emptyLabel?: string
  onProtect: () => void
  onSignIn?: () => void
  showSignIn?: boolean
}) {
  const { colors, ui } = useTheme()
  return (
    <View style={ui.card}>
      <View
        style={{
          borderLeftColor: 'transparent',
          borderLeftWidth: 8,
          borderRightColor: 'transparent',
          borderRightWidth: 8,
          borderTopColor: colors.accent,
          borderTopWidth: 12,
        }}
      />
      <Text style={ui.h1}>{t.purchases.homeTitle}</Text>
      <Text style={ui.muted}>
        {emptyLabel ? `${emptyLabel} ${t.purchases.homeSubtitle}` : t.purchases.homeSubtitle}
      </Text>

      <View style={{ gap: 8, marginTop: 2 }}>
        <Text style={ui.label}>{t.purchases.guideTitle}</Text>
        {t.purchases.steps.map((step, idx) => (
          <View key={step} style={{ alignItems: 'flex-start', flexDirection: 'row', gap: 10 }}>
            <View
              style={{
                alignItems: 'center',
                backgroundColor: colors.surfaceSubtle,
                borderColor: colors.line,
                borderRadius: 11,
                borderWidth: 1,
                height: 22,
                justifyContent: 'center',
                marginTop: 1,
                width: 22,
              }}
            >
              <Text style={{ color: colors.text, fontSize: 12, fontWeight: '700' }}>{idx + 1}</Text>
            </View>
            <Text style={[ui.text, { flex: 1 }]}>{step}</Text>
          </View>
        ))}
      </View>

      <View style={{ gap: 10, marginTop: 6 }}>
        <AppButton onPress={onProtect} title={t.track.openTrack} />
        {showSignIn && onSignIn ? (
          <>
            <View style={ui.divider} />
            <Text style={ui.small}>{t.purchases.signInHint}</Text>
            <AppButton kind="secondary" onPress={onSignIn} title={t.purchases.signInCta} />
          </>
        ) : null}
      </View>
    </View>
  )
}

function DemoStoreCard() {
  const { ui } = useTheme()
  return (
    <View style={ui.card}>
      <View style={{ gap: 4 }}>
        <Text style={ui.h3}>{t.purchases.demoTitle}</Text>
        <Text style={ui.muted}>{t.purchases.demoHint}</Text>
      </View>
      <AppButton
        compact
        kind="secondary"
        onPress={() => void Linking.openURL(DEMO_STORE_URL)}
        title={t.track.buyDemo}
      />
    </View>
  )
}

function SummaryTile({ highlight, label, value }: { highlight?: boolean; label: string; value: string }) {
  const { colors } = useTheme()
  return (
    <View
      style={{
        backgroundColor: highlight ? colors.accentSoft : colors.surfaceSubtle,
        borderColor: highlight ? colors.accent : colors.line,
        borderRadius: 14,
        borderWidth: 1,
        flex: 1,
        gap: 2,
        paddingHorizontal: 14,
        paddingVertical: 10,
      }}
    >
      <Text style={{ color: colors.muted, fontSize: 12, fontWeight: '600' }}>{label}</Text>
      <Text style={{ color: highlight ? colors.accentEmphasis : colors.text, fontFamily: brandFont, fontSize: 24 }}>
        {value}
      </Text>
    </View>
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
  const { colors, ui } = useTheme()
  const storeName =
    p.store === 'demo' ? t.purchases.storeDemo : (t.watched.store[p.store as keyof typeof t.watched.store] ?? p.store)

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [ui.card, pressed && { backgroundColor: colors.surfaceRaised }]}
    >
      <View style={ui.row}>
        <Text style={ui.small}>{storeName}</Text>
        <Pill label={t.purchases.status[p.status]} tone={tone[p.status]} />
      </View>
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
        {p.expiresAt ? (
          <Text style={ui.small}>{t.purchases.until.replace('{date}', localDate(p.expiresAt))}</Text>
        ) : null}
      </View>
      {p.paidUsdc !== null ? (
        <>
          <View style={ui.divider} />
          <Text style={[ui.strong, { color: colors.accentEmphasis }]}>
            {t.purchases.paidUsdc.replace('{amount}', formatUsdc(p.paidUsdc))}
          </Text>
        </>
      ) : null}
    </Pressable>
  )
}

function localDate(at: string): string {
  const d = new Date(at)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()}`
}
