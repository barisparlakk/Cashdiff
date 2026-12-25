// The Refunds tab (docs/INTERFACES.md §15): prioritizes actual refund amounts and CoinGecko's
// "what your refund is really worth" context alongside the payout wallet's USDC balance.
import { useFocusEffect, useRouter } from 'expo-router'
import { useCallback, useEffect, useState } from 'react'
import { ActivityIndicator, Linking, Pressable, RefreshControl, ScrollView, Text, View } from 'react-native'
import { AppButton } from '@/components/app-button'
import { CoinGeckoAttribution } from '@/components/coingecko-attribution'
import { EmptyState } from '@/components/empty-state'
import { Pill } from '@/components/pill'
import { SectionTitle } from '@/components/section-title'
import { t } from '@/constants/copy'
import { SeekerBadge } from '@/features/genesis/seeker-badge'
import { useTheme } from '@/features/theme/theme-provider'
import { formatKurus } from '@/features/track/track-url'
import { useSavedWallet } from '@/features/wallet/use-saved-wallet'
import { shortAddress } from '@/features/wallet/wallet-logic'
import { explorerTx } from './refunds-api'
import { formatDiff, formatUsdc, Market, Payout, totals, worth } from './refunds-logic'
import { useMarket, usePayouts, useUsdcBalance } from './use-refunds'

export function RefundsFeature({ userId }: { userId: string | null }) {
  const router = useRouter()
  const { colors, ui } = useTheme()
  const payouts = usePayouts(userId)
  const market = useMarket(payouts.data)
  const { saved } = useSavedWallet(userId)
  const balance = useUsdcBalance(saved)
  const [refreshing, setRefreshing] = useState(false)

  const refetchAll = useCallback(async () => {
    await Promise.all([payouts.refetch(), saved ? balance.refetch() : null, market.refetch()])
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [saved])

  // A new refund from the 30 s poll means new USDC in the wallet, so read the balance again then too.
  const payoutCount = payouts.data?.length
  useEffect(() => {
    if (payoutCount && saved) void balance.refetch()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [payoutCount, saved])

  // Coming back to the tab re-reads everything, so a refund paid meanwhile shows up.
  useFocusEffect(
    useCallback(() => {
      if (userId) void refetchAll()
    }, [userId, refetchAll]),
  )

  async function onRefresh() {
    setRefreshing(true)
    await refetchAll()
    setRefreshing(false)
  }

  if (!userId) {
    return (
      <ScrollView contentContainerStyle={ui.content}>
        <View style={{ gap: 10 }}>
          <Text style={ui.heroTitle}>{t.refunds.empty}</Text>
          <Text style={ui.muted}>{t.refunds.signInFirst}</Text>
        </View>
        <AppButton onPress={() => router.navigate('/settings')} title={t.refunds.openSettings} />
      </ScrollView>
    )
  }

  const list = payouts.data ?? []
  const hasPayouts = list.length > 0
  const sum = hasPayouts ? totals(list, market.data ?? null) : null

  return (
    <ScrollView
      contentContainerStyle={ui.content}
      refreshControl={
        <RefreshControl
          colors={[colors.accentText]}
          onRefresh={onRefresh}
          progressBackgroundColor={colors.accent}
          refreshing={refreshing}
          tintColor={colors.accent}
        />
      }
    >
      {hasPayouts && sum ? (
        <>
          <RefundsHero count={list.length} nowKurus={sum.nowKurus} totalUsdc={sum.usdc} />
          <WorthCard failed={market.isError} market={market.data ?? null} payouts={list} />
          <WalletCard balance={balance.data} failed={balance.isError} saved={saved} />
          <View style={{ gap: 12 }}>
            <SectionTitle>{t.refunds.historyTitle}</SectionTitle>
            <View style={ui.list}>
              {list.map((p) => (
                <PayoutRow key={p.policyId} market={market.data ?? null} payout={p} />
              ))}
            </View>
          </View>
        </>
      ) : (
        <>
          <WalletCard balance={balance.data} failed={balance.isError} hero saved={saved} />
          {payouts.isPending ? (
            <View style={{ alignItems: 'center', flexDirection: 'row', gap: 12 }}>
              <ActivityIndicator color={colors.accent} />
              <Text style={[ui.muted, { flex: 1 }]}>{t.refunds.loading}</Text>
            </View>
          ) : payouts.isError ? (
            <View style={ui.card}>
              <Text style={ui.danger}>{t.refunds.readFailed}</Text>
              <AppButton compact kind="secondary" onPress={() => void refetchAll()} title={t.product.retry} />
            </View>
          ) : (
            <EmptyState title={t.refunds.empty} hint={t.refunds.hint} />
          )}
        </>
      )}
    </ScrollView>
  )
}

function RefundsHero({ count, nowKurus, totalUsdc }: { count: number; nowKurus: number | null; totalUsdc: number }) {
  const { ui } = useTheme()
  return (
    <View style={ui.hero}>
      <Text style={ui.heroLabel}>{t.refunds.totalTitle}</Text>
      <Text
        adjustsFontSizeToFit
        maxFontSizeMultiplier={1.1}
        minimumFontScale={0.6}
        numberOfLines={1}
        style={ui.heroValue}
      >
        {formatUsdc(totalUsdc)}
      </Text>
      <Text style={ui.heroNote}>{t.refunds.confirmedCount.replace('{count}', String(count))}</Text>
      {nowKurus !== null ? (
        <Text style={ui.strong}>{t.refunds.todayWorth.replace('{value}', formatKurus(nowKurus))}</Text>
      ) : null}
    </View>
  )
}

function WalletCard({
  balance,
  failed,
  hero,
  saved,
}: {
  balance: number | undefined
  failed: boolean
  hero?: boolean
  saved: string | null | undefined
}) {
  const { colors, ui } = useTheme()
  const value = balance !== undefined ? formatUsdc(balance) : failed ? '—' : '…'
  if (hero) {
    return (
      <View style={ui.hero}>
        <Text style={ui.heroLabel}>{t.refunds.balanceTitle}</Text>
        {saved === undefined ? (
          <View style={{ alignItems: 'flex-start', paddingVertical: 8 }}>
            <ActivityIndicator color={colors.accent} />
          </View>
        ) : saved === null ? (
          <Text style={ui.text}>{t.refunds.noWallet}</Text>
        ) : (
          <>
            <Text
              adjustsFontSizeToFit
              maxFontSizeMultiplier={1.1}
              minimumFontScale={0.6}
              numberOfLines={1}
              style={ui.heroValue}
            >
              {value}
            </Text>
            {failed ? <Text style={ui.danger}>{t.refunds.balanceFailed}</Text> : null}
            <Text style={ui.heroNote}>{shortAddress(saved)}</Text>
            <SeekerBadge wallet={saved} />
          </>
        )}
      </View>
    )
  }

  return (
    <View style={[ui.list, ui.rule, { gap: 6 }]}>
      <View style={[ui.row, { flexWrap: 'wrap' }]}>
        <View style={{ flexShrink: 1, gap: 2 }}>
          <Text style={ui.small}>{t.refunds.balanceTitle}</Text>
          {saved === undefined ? (
            <View style={{ alignItems: 'flex-start', paddingTop: 2 }}>
              <ActivityIndicator color={colors.accent} size="small" />
            </View>
          ) : saved === null ? (
            <Text style={ui.muted}>{t.refunds.noWallet}</Text>
          ) : (
            <Text style={ui.strong}>{shortAddress(saved)}</Text>
          )}
        </View>
        {saved ? <Text style={[ui.h2, { marginLeft: 'auto' }]}>{value}</Text> : null}
      </View>
      {saved ? <SeekerBadge wallet={saved} /> : null}
      {failed ? <Text style={ui.danger}>{t.refunds.balanceFailed}</Text> : null}
    </View>
  )
}

function WorthCard({ failed, market, payouts }: { failed: boolean; market: Market | null; payouts: Payout[] }) {
  const { colors, ui } = useTheme()
  const sum = totals(payouts, market)
  return (
    <View style={ui.card}>
      <View style={{ gap: 4 }}>
        <SectionTitle>{t.refunds.worthTitle}</SectionTitle>
        {market && sum.nowKurus !== null ? <Text style={ui.muted}>{t.refunds.worthHint}</Text> : null}
      </View>
      {market && sum.nowKurus !== null ? (
        <>
          <View>
            {sum.thenKurus !== null ? <Box label={t.refunds.worthThen} value={formatKurus(sum.thenKurus)} /> : null}
            <Box highlight label={t.refunds.worthNow} value={formatKurus(sum.nowKurus)} />
          </View>
          {sum.diffKurus !== null ? <Verdict diffKurus={sum.diffKurus} /> : null}
          <View>
            <Text style={ui.small}>{t.refunds.rateNow.replace('{rate}', formatKurus(market.kurus_per_usdc))}</Text>
            <CoinGeckoAttribution attribution={market.attribution} />
          </View>
        </>
      ) : failed ? (
        <Text style={ui.muted}>{t.refunds.worthUnavailable}</Text>
      ) : (
        <View style={{ alignItems: 'center', flexDirection: 'row', gap: 10 }}>
          <ActivityIndicator color={colors.accent} size="small" />
          <Text style={ui.muted}>{t.refunds.worthLoading}</Text>
        </View>
      )}
    </View>
  )
}

function PayoutRow({ market, payout }: { market: Market | null; payout: Payout }) {
  const { colors, ui } = useTheme()
  const w = market ? worth(payout, market) : null
  return (
    <View style={[ui.rule, { gap: 8 }]}>
      <View style={{ alignItems: 'flex-start', flexDirection: 'row', gap: 12 }}>
        <View style={{ flex: 1, gap: 2 }}>
          <Text numberOfLines={2} style={ui.strong}>
            {payout.title ?? t.refunds.unknownProduct}
          </Text>
          <View style={{ alignItems: 'center', flexDirection: 'row', gap: 8 }}>
            <View
              style={{
                borderLeftColor: 'transparent',
                borderLeftWidth: 5,
                borderRightColor: 'transparent',
                borderRightWidth: 5,
                borderTopColor: colors.paid,
                borderTopWidth: 8,
              }}
            />
            <Text style={[ui.small, { flexShrink: 1 }]}>
              {t.refunds.paidOn.replace('{date}', localDate(payout.createdAt))}
            </Text>
          </View>
        </View>
        <Text style={[ui.amount, { flexShrink: 0 }]}>{formatUsdc(payout.amountUsdc)}</Text>
      </View>

      {w ? (
        <Text style={ui.small}>
          {w.thenKurus !== null ? `${formatKurus(w.thenKurus)} → ` : ''}
          <Text style={[ui.amount, { fontSize: 14 }]}>{formatKurus(w.nowKurus)}</Text>
        </Text>
      ) : null}
      {w && w.diffKurus !== null ? <Verdict diffKurus={w.diffKurus} /> : null}

      {payout.tx ? (
        <Pressable
          accessibilityLabel={t.refunds.viewTx}
          accessibilityRole="link"
          onPress={() => void Linking.openURL(explorerTx(payout.tx!))}
          style={({ pressed }) => ({
            alignSelf: 'flex-start',
            justifyContent: 'center',
            minHeight: 48,
            opacity: pressed ? 0.65 : 1,
          })}
        >
          <Text style={ui.link}>{t.refunds.viewTx}</Text>
        </Pressable>
      ) : null}
    </View>
  )
}

function Box({ highlight, label, value }: { highlight?: boolean; label: string; value: string }) {
  const { ui } = useTheme()
  return (
    <View style={[ui.row, highlight ? ui.money : ui.rule, { flexWrap: 'wrap', gap: 8 }]}>
      <Text style={highlight ? ui.text : ui.muted}>{label}</Text>
      <Text style={[ui.amount, { marginLeft: 'auto' }]}>{value}</Text>
    </View>
  )
}

function Verdict({ diffKurus }: { diffKurus: number }) {
  const diff = formatDiff(diffKurus, formatKurus).replace(/^[+−]/, '')
  if (diffKurus === 0) return <Pill label={t.refunds.worthSame} />
  return diffKurus > 0 ? (
    <Pill label={t.refunds.worthGain.replace('{diff}', diff)} tone="up" />
  ) : (
    <Pill label={t.refunds.worthLoss.replace('{diff}', diff)} tone="down" />
  )
}

/** "07.12.2026" in the phone's own day. */
function localDate(at: string): string {
  const d = new Date(at)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()}`
}
