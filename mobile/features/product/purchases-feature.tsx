// The Purchases tab (Home): the total saved with CoinGecko's TRY conversion, purchase rows, the two
// actions, and public watched prices for guests.
import { useFocusEffect, useRouter } from 'expo-router'
import { useCallback, useMemo, useState } from 'react'
import { ActivityIndicator, Linking, Pressable, RefreshControl, ScrollView, Text, View } from 'react-native'
import { AppButton } from '@/components/app-button'
import { CoinGeckoAttribution } from '@/components/coingecko-attribution'
import { Pill, PillTone } from '@/components/pill'
import { SectionTitle } from '@/components/section-title'
import { t } from '@/constants/copy'
import { fonts } from '@/constants/theme'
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
          <View style={{ alignItems: 'center', flexDirection: 'row', gap: 12 }}>
            <ActivityIndicator color={colors.accent} />
            <Text style={[ui.muted, { flex: 1 }]}>{t.purchases.loading}</Text>
          </View>
          <ActionButtons onProtect={() => router.push('/track')} />
        </>
      ) : purchases.isError ? (
        <>
          <View style={ui.card}>
            <Text style={ui.danger}>{t.purchases.readFailed}</Text>
            <AppButton compact kind="secondary" onPress={() => void refetch()} title={t.product.retry} />
          </View>
          <ActionButtons onProtect={() => router.push('/track')} />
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

          <View style={{ gap: 12 }}>
            <SectionTitle>{t.purchases.sectionTitle}</SectionTitle>
            <View style={ui.list}>
              {list.map((p) => (
                <PurchaseRow
                  key={p.policyId}
                  onPress={() => router.push({ pathname: '/product/[id]', params: { id: p.policyId } })}
                  purchase={p}
                />
              ))}
            </View>
          </View>

          <ActionButtons onProtect={() => router.push('/track')} />

          {market.data ? <CoinGeckoAttribution attribution={market.data.attribution} /> : null}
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
  const { colors, ui } = useTheme()
  const hasRate = kurusPerUsdc !== null
  const primaryValue = hasRate ? formatKurus(usdcToKurus(totalPaidUsdc, kurusPerUsdc)) : formatUsdc(totalPaidUsdc)
  const summary = (hasRate ? t.purchases.heroSummary : t.purchases.heroSummaryNoRate)
    .replace('{usdc}', formatUsdc(totalPaidUsdc))
    .replace('{paid}', String(paidCount))
    .replace('{active}', String(activeCount))

  return (
    <View style={ui.hero}>
      <Text style={ui.heroLabel}>{t.purchases.heroLabel}</Text>
      <Text
        adjustsFontSizeToFit
        maxFontSizeMultiplier={1.1}
        minimumFontScale={0.6}
        numberOfLines={1}
        style={ui.heroValue}
      >
        {primaryValue}
      </Text>
      <Text style={ui.heroNote}>{summary}</Text>
    </View>
  )
}

function ActionButtons({ onProtect }: { onProtect: () => void }) {
  const { ui } = useTheme()
  return (
    <View style={{ gap: 10 }}>
      <AppButton onPress={() => void Linking.openURL(DEMO_STORE_URL)} title={t.track.buyDemo} />
      <AppButton kind="secondary" onPress={onProtect} title={t.track.openTrack} />
      <Text style={ui.small}>{t.purchases.demoHint}</Text>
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
    <View style={{ gap: 20 }}>
      <View style={{ gap: 10 }}>
        <Text style={ui.heroTitle}>{t.purchases.homeTitle}</Text>
        <Text style={ui.muted}>{t.track.protectionWindow}</Text>
        {emptyLabel ? <Text style={ui.strong}>{emptyLabel}</Text> : null}
      </View>

      <View style={{ gap: 10 }}>
        <Text style={ui.h3}>{t.purchases.guideTitle}</Text>
        <View style={ui.list}>
          {t.purchases.steps.map((step, idx) => (
            <View key={step} style={[ui.rule, { flexDirection: 'row', gap: 14 }]}>
              <Text style={[ui.text, { color: colors.muted }]}>{idx + 1}</Text>
              <Text style={[ui.text, { flex: 1 }]}>{step}</Text>
            </View>
          ))}
        </View>
      </View>

      <View style={{ gap: 10 }}>
        <AppButton onPress={() => void Linking.openURL(DEMO_STORE_URL)} title={t.track.buyDemo} />
        <AppButton kind="secondary" onPress={onProtect} title={t.purchases.protectByLink} />
        <Text style={ui.small}>{t.purchases.demoFirstHint}</Text>
        {showSignIn && onSignIn ? (
          <AppButton compact kind="secondary" onPress={onSignIn} title={t.purchases.signInCta} />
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
      style={({ pressed }) => [ui.rule, { gap: 6 }, pressed && { backgroundColor: colors.surfaceSubtle }]}
    >
      <Text numberOfLines={2} style={ui.strong}>
        {p.title ?? t.product.title}
      </Text>
      <View style={[ui.row, { flexWrap: 'wrap', gap: 8 }]}>
        <Text numberOfLines={1} style={[ui.small, { flexShrink: 1 }]}>
          {storeName}
        </Text>
        <Text style={ui.small}>{t.purchases.paidPrice.replace('{price}', formatKurus(p.purchasePrice))}</Text>
      </View>
      <View style={[ui.row, { flexWrap: 'wrap', gap: 8 }]}>
        <Pill label={t.purchases.status[p.status]} tone={tone[p.status]} />
        {progress ? (
          <Text style={[ui.small, { color: colors.text, fontFamily: fonts.semibold }]}>
            {t.purchases.daysLeft.replace('{days}', String(progress.daysLeft))}
          </Text>
        ) : p.paidUsdc !== null ? (
          <View style={[ui.money, { paddingHorizontal: 10, paddingVertical: 4 }]}>
            <Text style={ui.amount}>{t.purchases.paidUsdc.replace('{amount}', formatUsdc(p.paidUsdc))}</Text>
          </View>
        ) : null}
      </View>
      {p.expiresAt ? <Text style={ui.small}>{t.purchases.until.replace('{date}', localDate(p.expiresAt))}</Text> : null}
    </Pressable>
  )
}

function localDate(at: string): string {
  const d = new Date(at)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()}`
}
