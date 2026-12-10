// The Purchases tab (Home): yellow total-saved hero with CoinGecko TRY conversion, clear primary
// actions, polished purchase rows with a 30-day countdown bar, and public watched prices for guests.
import { useFocusEffect, useRouter } from 'expo-router'
import { useCallback, useMemo, useState } from 'react'
import { ActivityIndicator, Linking, Pressable, RefreshControl, ScrollView, Text, View } from 'react-native'
import { AppButton } from '@/components/app-button'
import { AppIcon } from '@/components/app-icon'
import { CoinGeckoAttribution } from '@/components/coingecko-attribution'
import { Pill, PillTone } from '@/components/pill'
import { t } from '@/constants/copy'
import { formatUsdc, usdcToKurus } from '@/features/refunds/refunds-logic'
import { useMarket } from '@/features/refunds/use-refunds'
import { useTheme } from '@/features/theme/theme-provider'
import { formatKurus } from '@/features/track/track-url'
import { Purchase } from './product-api'
import { protectionProgress } from './product-logic'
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

  const list = purchases.data ?? []
  const hasPurchases = Boolean(userId && list.length > 0)
  const todayScope = useMemo(() => (hasPurchases ? [{ createdAt: new Date().toISOString() }] : []), [hasPurchases])
  const market = useMarket(todayScope)
  const { refetch: refetchMarket } = market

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
        <WatchedList />
      </ScrollView>
    )
  }

  const activeCount = list.filter((p) => p.status === 'active' || p.status === 'pending').length
  const paidCount = list.filter((p) => p.status === 'paid').length
  const totalPaidUsdc = list.reduce((sum, p) => sum + (p.paidUsdc ?? 0), 0)

  return (
    <ScrollView
      contentContainerStyle={ui.content}
      refreshControl={
        <RefreshControl
          onRefresh={async () => {
            setRefreshing(true)
            await Promise.all([refetch(), hasPurchases ? refetchMarket() : null])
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
          <ActionButtons onProtect={() => router.push('/track')} />
          <ActivityIndicator color={colors.accent} style={{ marginTop: 12 }} />
        </>
      ) : purchases.isError ? (
        <>
          <ActionButtons onProtect={() => router.push('/track')} />
          <View style={ui.card}>
            <Text style={ui.danger}>{t.purchases.readFailed}</Text>
          </View>
        </>
      ) : list.length === 0 ? (
        <>
          <HomeGuideCard emptyLabel={t.purchases.empty} onProtect={() => router.push('/track')} />
          <WatchedList />
        </>
      ) : (
        <>
          <SavedHero
            activeCount={activeCount}
            kurusPerUsdc={market.data?.kurus_per_usdc ?? null}
            paidCount={paidCount}
            totalPaidUsdc={totalPaidUsdc}
          />

          <ActionButtons onProtect={() => router.push('/track')} />

          <View style={[ui.row, { marginTop: 4 }]}>
            <Text style={ui.label}>{t.purchases.sectionTitle}</Text>
            <Text style={ui.small}>{list.length}</Text>
          </View>

          <View style={{ gap: 12 }}>
            {list.map((p) => (
              <PurchaseRow
                key={p.policyId}
                onPress={() => router.push({ pathname: '/product/[id]', params: { id: p.policyId } })}
                purchase={p}
              />
            ))}
          </View>

          {market.data ? (
            <View style={{ alignItems: 'flex-end', marginTop: 2 }}>
              <CoinGeckoAttribution attribution={market.data.attribution} />
            </View>
          ) : null}
        </>
      )}
    </ScrollView>
  )
}

function SavedHero({
  activeCount,
  kurusPerUsdc,
  paidCount,
  totalPaidUsdc,
}: {
  activeCount: number
  kurusPerUsdc: number | null
  paidCount: number
  totalPaidUsdc: number
}) {
  const { ui } = useTheme()
  const hasRate = kurusPerUsdc !== null
  const primaryValue = hasRate ? formatKurus(usdcToKurus(totalPaidUsdc, kurusPerUsdc)) : formatUsdc(totalPaidUsdc)
  const summary = (hasRate ? t.purchases.heroSummary : t.purchases.heroSummaryNoRate)
    .replace('{usdc}', formatUsdc(totalPaidUsdc))
    .replace('{paid}', String(paidCount))
    .replace('{active}', String(activeCount))

  return (
    <View style={ui.hero}>
      <Text style={ui.heroLabel}>{t.purchases.heroLabel}</Text>
      <Text style={ui.heroValue}>{primaryValue}</Text>
      <Text style={ui.heroNote}>{summary}</Text>
    </View>
  )
}

function ActionButtons({ onProtect }: { onProtect: () => void }) {
  const { ui } = useTheme()
  return (
    <View style={{ gap: 10 }}>
      <AppButton icon="plus" onPress={onProtect} title={t.track.openTrack} />
      <AppButton
        icon="store"
        kind="secondary"
        onPress={() => void Linking.openURL(DEMO_STORE_URL)}
        title={t.track.buyDemo}
      />
      <Text style={[ui.small, { textAlign: 'center' }]}>{t.purchases.demoHint}</Text>
    </View>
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
                backgroundColor: colors.surfaceRaised,
                borderRadius: 11,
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

      <View style={{ gap: 10, marginTop: 4 }}>
        <AppButton icon="plus" onPress={onProtect} title={t.track.openTrack} />
        <AppButton
          icon="store"
          kind="secondary"
          onPress={() => void Linking.openURL(DEMO_STORE_URL)}
          title={t.track.buyDemo}
        />
        <Text style={[ui.small, { textAlign: 'center' }]}>{t.purchases.demoHint}</Text>
        {showSignIn && onSignIn ? (
          <>
            <View style={ui.divider} />
            <Text style={ui.small}>{t.purchases.signInHint}</Text>
            <AppButton icon="wallet" kind="secondary" onPress={onSignIn} title={t.purchases.signInCta} />
          </>
        ) : null}
      </View>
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
  const progress = p.status === 'active' && p.expiresAt ? protectionProgress(p.expiresAt) : null

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [ui.card, { gap: 10, padding: 14 }, pressed && { backgroundColor: colors.surfaceRaised }]}
    >
      <View style={{ alignItems: 'center', flexDirection: 'row', gap: 12 }}>
        <View style={ui.iconTile}>
          <AppIcon color={colors.accentEmphasis} name={p.store === 'demo' ? 'store' : 'bag'} size={20} />
        </View>
        <View style={{ flex: 1, gap: 4 }}>
          <View style={[ui.row, { alignItems: 'center', gap: 8 }]}>
            <Text numberOfLines={1} style={[ui.strong, { flex: 1 }]}>
              {p.title ?? t.product.title}
            </Text>
            <Pill label={t.purchases.status[p.status]} tone={tone[p.status]} />
          </View>
          <View style={ui.row}>
            <Text style={ui.small}>
              {t.purchases.paidPrice.replace('{price}', formatKurus(p.purchasePrice))} · {storeName}
            </Text>
            <AppIcon color={colors.faint} name="chevronRight" size={16} />
          </View>
        </View>
      </View>

      {progress ? (
        <View style={{ gap: 6 }}>
          <View style={{ backgroundColor: colors.surfaceRaised, borderRadius: 99, height: 5, overflow: 'hidden' }}>
            <View
              style={{
                backgroundColor: colors.accent,
                borderRadius: 99,
                height: '100%',
                width: `${Math.max(progress.daysLeft > 0 ? 4 : 0, Math.round(progress.ratio * 100))}%`,
              }}
            />
          </View>
          <Text style={ui.small}>{t.purchases.daysLeft.replace('{days}', String(progress.daysLeft))}</Text>
        </View>
      ) : p.paidUsdc !== null ? (
        <View style={[ui.row, { borderTopColor: colors.line, borderTopWidth: 1, paddingTop: 8 }]}>
          <Text style={[ui.strong, { color: colors.accentEmphasis }]}>
            {t.purchases.paidUsdc.replace('{amount}', formatUsdc(p.paidUsdc))}
          </Text>
          {p.expiresAt ? (
            <Text style={ui.small}>{t.purchases.until.replace('{date}', localDate(p.expiresAt))}</Text>
          ) : null}
        </View>
      ) : p.expiresAt ? (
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
