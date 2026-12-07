// The Refunds tab (docs/INTERFACES.md §15): the payout wallet's USDC, every confirmed refund, and
// "what your refund is really worth": the USDC in lira today next to the same money kept in lira.
import { useFocusEffect, useRouter } from 'expo-router'
import { useCallback, useEffect, useState } from 'react'
import { ActivityIndicator, Linking, Pressable, RefreshControl, ScrollView, Text, View } from 'react-native'
import { AppButton } from '@/components/app-button'
import { CoinGeckoAttribution } from '@/components/coingecko-attribution'
import { EmptyState } from '@/components/empty-state'
import { Pill } from '@/components/pill'
import { t } from '@/constants/copy'
import { brandFont, colors, ui } from '@/constants/theme'
import { SeekerBadge } from '@/features/genesis/seeker-badge'
import { formatKurus } from '@/features/track/track-url'
import { useSavedWallet } from '@/features/wallet/use-saved-wallet'
import { shortAddress } from '@/features/wallet/wallet-logic'
import { explorerTx } from './refunds-api'
import { formatDiff, formatUsdc, Market, Payout, totals, worth } from './refunds-logic'
import { useMarket, usePayouts, useUsdcBalance } from './use-refunds'

export function RefundsFeature({ userId }: { userId: string | null }) {
  const router = useRouter()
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
      <View style={ui.content}>
        <EmptyState title={t.refunds.empty} hint={t.refunds.signInFirst} />
        <AppButton kind="secondary" onPress={() => router.navigate('/settings')} title={t.refunds.openSettings} />
      </View>
    )
  }

  const list = payouts.data ?? []
  return (
    <ScrollView
      contentContainerStyle={ui.content}
      refreshControl={
        <RefreshControl
          colors={[colors.navy]}
          onRefresh={onRefresh}
          progressBackgroundColor={colors.yellow}
          refreshing={refreshing}
          tintColor={colors.yellow}
        />
      }
    >
      <WalletCard balance={balance.data} failed={balance.isError} saved={saved} />

      {payouts.isPending ? (
        <ActivityIndicator color={colors.yellow} />
      ) : payouts.isError ? (
        <Text style={ui.danger}>{t.refunds.readFailed}</Text>
      ) : list.length === 0 ? (
        <EmptyState title={t.refunds.empty} hint={t.refunds.hint} />
      ) : (
        <>
          <WorthCard failed={market.isError} market={market.data ?? null} payouts={list} />
          <Text style={[ui.label, { marginTop: 6 }]}>{t.tabs.refunds}</Text>
          {list.map((p) => (
            <PayoutRow key={p.policyId} market={market.data ?? null} payout={p} />
          ))}
        </>
      )}
    </ScrollView>
  )
}

function WalletCard({
  balance,
  failed,
  saved,
}: {
  balance: number | undefined
  failed: boolean
  saved: string | null | undefined
}) {
  return (
    <View style={ui.hero}>
      <Text style={ui.heroLabel}>{t.refunds.balanceTitle}</Text>
      {saved === undefined ? (
        <ActivityIndicator color={colors.navy} />
      ) : saved === null ? (
        <Text style={[ui.heroNote, { fontSize: 15 }]}>{t.refunds.noWallet}</Text>
      ) : (
        <>
          <Text style={ui.heroValue}>{balance !== undefined ? formatUsdc(balance) : failed ? '—' : '…'}</Text>
          {failed ? <Text style={[ui.heroNote, { fontWeight: '700' }]}>{t.refunds.balanceFailed}</Text> : null}
          <View style={{ alignItems: 'center', flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            <Text style={ui.heroNote}>{shortAddress(saved)}</Text>
            <SeekerBadge wallet={saved} />
          </View>
        </>
      )}
    </View>
  )
}

function WorthCard({ failed, market, payouts }: { failed: boolean; market: Market | null; payouts: Payout[] }) {
  const sum = totals(payouts, market)
  return (
    <View style={ui.card}>
      <View style={ui.row}>
        <Text style={ui.label}>{t.refunds.totalTitle}</Text>
        <Text style={[ui.h2, { color: colors.yellow }]}>{formatUsdc(sum.usdc)}</Text>
      </View>
      <View style={ui.divider} />
      <Text style={ui.h2}>{t.refunds.worthTitle}</Text>
      {market && sum.nowKurus !== null ? (
        <>
          <Text style={ui.muted}>{t.refunds.worthHint}</Text>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            {sum.thenKurus !== null ? <Box label={t.refunds.worthThen} value={formatKurus(sum.thenKurus)} /> : null}
            <Box highlight label={t.refunds.worthNow} value={formatKurus(sum.nowKurus)} />
          </View>
          {sum.diffKurus !== null ? <Verdict diffKurus={sum.diffKurus} /> : null}
          <Text style={ui.small}>{t.refunds.rateNow.replace('{rate}', formatKurus(market.kurus_per_usdc))}</Text>
          <CoinGeckoAttribution attribution={market.attribution} />
        </>
      ) : failed ? (
        <Text style={ui.muted}>{t.refunds.worthUnavailable}</Text>
      ) : (
        <ActivityIndicator color={colors.yellow} />
      )}
    </View>
  )
}

function PayoutRow({ market, payout }: { market: Market | null; payout: Payout }) {
  const w = market ? worth(payout, market) : null
  return (
    <View style={ui.card}>
      <View style={[ui.row, { alignItems: 'flex-start' }]}>
        <View style={{ flex: 1, gap: 2 }}>
          <Text numberOfLines={2} style={ui.h3}>
            {payout.title ?? t.refunds.unknownProduct}
          </Text>
          <Text style={ui.small}>{t.refunds.paidOn.replace('{date}', localDate(payout.createdAt))}</Text>
        </View>
        <Text style={{ color: colors.yellow, fontFamily: brandFont, fontSize: 18 }}>
          {formatUsdc(payout.amountUsdc)}
        </Text>
      </View>
      {w ? (
        <>
          <View style={ui.divider} />
          {w.thenKurus !== null ? <Line label={t.refunds.worthThen} value={formatKurus(w.thenKurus)} /> : null}
          <Line label={t.refunds.worthNow} value={formatKurus(w.nowKurus)} strong />
          {w.diffKurus !== null ? <Verdict diffKurus={w.diffKurus} /> : null}
        </>
      ) : null}
      {payout.tx ? (
        <Pressable accessibilityRole="link" onPress={() => void Linking.openURL(explorerTx(payout.tx!))}>
          <Text style={ui.link}>{t.refunds.viewTx} ›</Text>
        </Pressable>
      ) : null}
    </View>
  )
}

function Box({ highlight, label, value }: { highlight?: boolean; label: string; value: string }) {
  return (
    <View
      style={{
        backgroundColor: highlight ? colors.yellowSoft : colors.navyDeep,
        borderColor: highlight ? colors.yellow : 'transparent',
        borderRadius: 14,
        borderWidth: 1,
        flex: 1,
        gap: 4,
        padding: 12,
      }}
    >
      <Text style={ui.small}>{label}</Text>
      <Text style={[ui.h2, { color: highlight ? colors.yellow : colors.text }]}>{value}</Text>
    </View>
  )
}

function Line({ label, strong, value }: { label: string; strong?: boolean; value: string }) {
  return (
    <View style={ui.row}>
      <Text style={ui.muted}>{label}</Text>
      <Text style={strong ? ui.strong : ui.text}>{value}</Text>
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
