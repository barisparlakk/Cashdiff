// The Purchases tab (Home): yellow total-saved hero with CoinGecko TRY conversion, clear primary
// actions, polished purchase rows with a 30-day countdown bar, and public watched prices for guests.
import { useFocusEffect, useRouter } from 'expo-router'
import { useCallback, useMemo, useState } from 'react'
import { ActivityIndicator, Linking, Pressable, RefreshControl, ScrollView, Text, View } from 'react-native'
import { AppButton } from '@/components/app-button'
import { AppIcon, type AppIconName } from '@/components/app-icon'
import { CoinGeckoAttribution } from '@/components/coingecko-attribution'
import { Pill, PillTone } from '@/components/pill'
import { SectionTitle } from '@/components/section-title'
import { t } from '@/constants/copy'
import { brandFont, radii } from '@/constants/theme'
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
          <View style={[ui.card, { alignItems: 'center', flexDirection: 'row', gap: 12, paddingVertical: 18 }]}>
            <ActivityIndicator color={colors.accent} />
            <Text style={[ui.muted, { flex: 1 }]}>{t.purchases.loading}</Text>
          </View>
        </>
      ) : purchases.isError ? (
        <>
          <ActionButtons onProtect={() => router.push('/track')} />
          <View style={ui.card}>
            <View style={{ alignItems: 'center', flexDirection: 'row', gap: 12 }}>
              <View
                style={{
                  alignItems: 'center',
                  backgroundColor: colors.downSoft,
                  borderRadius: 12,
                  height: 36,
                  justifyContent: 'center',
                  width: 36,
                }}
              >
                <AppIcon color={colors.down} name="alert" size={18} />
              </View>
              <Text style={[ui.danger, { flex: 1 }]}>{t.purchases.readFailed}</Text>
            </View>
            <AppButton compact kind="secondary" onPress={() => void refetch()} title={t.product.retry} />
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

          <View style={[ui.sectionRow, { marginTop: 2 }]}>
            <SectionTitle>{t.purchases.sectionTitle}</SectionTitle>
            <View style={ui.countBadge}>
              <Text style={ui.countText}>{list.length}</Text>
            </View>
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
  const { colors, ui } = useTheme()
  const hasRate = kurusPerUsdc !== null
  const primaryValue = hasRate ? formatKurus(usdcToKurus(totalPaidUsdc, kurusPerUsdc)) : formatUsdc(totalPaidUsdc)
  const summary = (hasRate ? t.purchases.heroSummary : t.purchases.heroSummaryNoRate)
    .replace('{usdc}', formatUsdc(totalPaidUsdc))
    .replace('{paid}', String(paidCount))
    .replace('{active}', String(activeCount))

  return (
    <View style={ui.hero}>
      <View style={ui.row}>
        <Text style={ui.heroLabel}>{t.purchases.heroLabel}</Text>
        <View
          style={{
            alignItems: 'center',
            backgroundColor: colors.accentChip,
            borderRadius: 10,
            height: 30,
            justifyContent: 'center',
            width: 30,
          }}
        >
          <AppIcon color={colors.accentText} name="shield" size={16} />
        </View>
      </View>
      <Text adjustsFontSizeToFit minimumFontScale={0.75} numberOfLines={1} style={ui.heroValue}>
        {primaryValue}
      </Text>
      <View style={{ backgroundColor: colors.accentLine, height: 1, marginVertical: 2 }} />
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
        compact
        icon="store"
        kind="secondary"
        onPress={() => void Linking.openURL(DEMO_STORE_URL)}
        title={t.track.buyDemo}
      />
      <Text style={[ui.small, { paddingHorizontal: 8, textAlign: 'center' }]}>{t.purchases.demoHint}</Text>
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
    <View style={[ui.hero, { gap: 16 }]}>
      <View style={{ gap: 10 }}>
        <View
          style={{
            alignItems: 'center',
            alignSelf: 'flex-start',
            backgroundColor: colors.accentChip,
            borderRadius: 999,
            flexDirection: 'row',
            gap: 6,
            paddingHorizontal: 10,
            paddingVertical: 5,
          }}
        >
          <AppIcon color={colors.navy} name="shield" size={14} />
          <Text style={{ color: colors.navy, fontSize: 12, fontWeight: '700' }}>{t.track.protectionWindow}</Text>
        </View>
        <Text style={ui.heroTitle}>{t.purchases.homeTitle}</Text>
        {emptyLabel ? (
          <View
            style={{
              alignItems: 'center',
              backgroundColor: colors.accentChip,
              borderRadius: radii.inner,
              flexDirection: 'row',
              gap: 10,
              paddingHorizontal: 12,
              paddingVertical: 10,
            }}
          >
            <AppIcon color={colors.navy} name="bag" size={16} />
            <Text style={[ui.heroNote, { flex: 1 }]}>{emptyLabel}</Text>
          </View>
        ) : null}
      </View>

      <View
        style={{
          backgroundColor: colors.onHeroPanel,
          borderRadius: radii.inner,
          gap: 10,
          padding: 14,
        }}
      >
        <Text style={[ui.h3, { color: colors.navy }]}>{t.purchases.guideTitle}</Text>
        {t.purchases.steps.map((step, idx) => (
          <View key={step} style={{ alignItems: 'flex-start', flexDirection: 'row', gap: 10 }}>
            <View
              style={{
                alignItems: 'center',
                backgroundColor: colors.navy,
                borderRadius: 12,
                height: 24,
                justifyContent: 'center',
                width: 24,
              }}
            >
              <Text
                style={{
                  color: colors.yellow,
                  fontFamily: brandFont,
                  fontSize: 14,
                  fontVariant: ['tabular-nums'],
                }}
              >
                {idx + 1}
              </Text>
            </View>
            <Text style={[ui.text, { color: colors.navy, flex: 1, paddingTop: 1 }]}>{step}</Text>
          </View>
        ))}
      </View>

      <View style={{ gap: 10 }}>
        <AppButton icon="store" onYellow onPress={() => void Linking.openURL(DEMO_STORE_URL)} title={t.track.buyDemo} />
        <Text style={[ui.heroNote, { textAlign: 'center' }]}>{t.purchases.demoFirstHint}</Text>
        <AppButton
          compact
          icon="plus"
          kind="secondary"
          onYellow
          onPress={onProtect}
          title={t.purchases.protectByLink}
        />
        {showSignIn && onSignIn ? (
          <>
            <View style={[ui.divider, { backgroundColor: colors.accentLine }]} />
            <AppButton
              compact
              icon="wallet"
              kind="secondary"
              onYellow
              onPress={onSignIn}
              title={t.purchases.signInCta}
            />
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
  const iconStyle: { bg: string; color: string; name: AppIconName } =
    p.status === 'paid'
      ? { bg: colors.accentSoft, color: colors.accentEmphasis, name: 'check' }
      : p.status === 'active'
        ? { bg: colors.upSoft, color: colors.up, name: 'shield' }
        : p.status === 'pending'
          ? { bg: colors.surfaceRaised, color: colors.muted, name: 'clock' }
          : { bg: colors.surfaceRaised, color: colors.muted, name: p.store === 'demo' ? 'store' : 'bag' }

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [ui.card, { gap: 12, padding: 15 }, pressed && { backgroundColor: colors.surfaceRaised }]}
    >
      <View style={{ alignItems: 'flex-start', flexDirection: 'row', gap: 12 }}>
        <View
          style={{
            alignItems: 'center',
            backgroundColor: iconStyle.bg,
            borderRadius: 12,
            height: 40,
            justifyContent: 'center',
            marginTop: 1,
            width: 40,
          }}
        >
          <AppIcon color={iconStyle.color} name={iconStyle.name} size={19} />
        </View>
        <View style={{ flex: 1, gap: 3 }}>
          <Text numberOfLines={2} style={ui.strong}>
            {p.title ?? t.product.title}
          </Text>
          <Text numberOfLines={1} style={ui.small}>
            {storeName}
          </Text>
        </View>
        <View style={{ paddingTop: 4 }}>
          <AppIcon color={colors.faint} name="chevronRight" size={16} />
        </View>
      </View>

      <View
        style={{
          alignItems: 'center',
          flexDirection: 'row',
          flexWrap: 'wrap',
          gap: 8,
          justifyContent: 'space-between',
        }}
      >
        <Text style={ui.amount}>{t.purchases.paidPrice.replace('{price}', formatKurus(p.purchasePrice))}</Text>
        <Pill label={t.purchases.status[p.status]} tone={tone[p.status]} />
      </View>

      {progress ? (
        <View style={{ borderTopColor: colors.line, borderTopWidth: 1, gap: 6, paddingTop: 10 }}>
          <View style={{ backgroundColor: colors.surfaceRaised, borderRadius: 99, height: 6, overflow: 'hidden' }}>
            <View
              style={{
                backgroundColor: colors.accent,
                borderRadius: 99,
                height: '100%',
                width: `${Math.max(progress.daysLeft > 0 ? 4 : 0, Math.round(progress.ratio * 100))}%`,
              }}
            />
          </View>
          <View style={[ui.row, { flexWrap: 'wrap', gap: 6 }]}>
            <Text style={[ui.small, { color: colors.text, fontVariant: ['tabular-nums'], fontWeight: '600' }]}>
              {t.purchases.daysLeft.replace('{days}', String(progress.daysLeft))}
            </Text>
            {p.expiresAt ? (
              <Text style={ui.small}>{t.purchases.until.replace('{date}', localDate(p.expiresAt))}</Text>
            ) : null}
          </View>
        </View>
      ) : p.paidUsdc !== null ? (
        <View
          style={[
            ui.row,
            {
              backgroundColor: colors.accentSoft,
              borderRadius: 12,
              flexWrap: 'wrap',
              gap: 6,
              paddingHorizontal: 12,
              paddingVertical: 9,
            },
          ]}
        >
          <Text
            style={{
              color: colors.accentEmphasis,
              fontFamily: brandFont,
              fontSize: 15,
              fontVariant: ['tabular-nums'],
            }}
          >
            {t.purchases.paidUsdc.replace('{amount}', formatUsdc(p.paidUsdc))}
          </Text>
          {p.expiresAt ? (
            <Text style={ui.small}>{t.purchases.until.replace('{date}', localDate(p.expiresAt))}</Text>
          ) : null}
        </View>
      ) : p.expiresAt ? (
        <View style={{ borderTopColor: colors.line, borderTopWidth: 1, paddingTop: 8 }}>
          <Text style={ui.small}>{t.purchases.until.replace('{date}', localDate(p.expiresAt))}</Text>
        </View>
      ) : null}
    </Pressable>
  )
}

function localDate(at: string): string {
  const d = new Date(at)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()}`
}
