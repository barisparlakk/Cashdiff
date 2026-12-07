// The Refunds tab (docs/INTERFACES.md §15): the payout wallet's USDC, every confirmed refund, and
// "what your refund is really worth": the USDC in lira today next to the same money kept in lira.
import { useFocusEffect, useRouter } from 'expo-router'
import { useCallback, useEffect, useState } from 'react'
import { ActivityIndicator, Linking, Pressable, RefreshControl, ScrollView, Text, View } from 'react-native'
import { AppButton } from '@/components/app-button'
import { EmptyState } from '@/components/empty-state'
import { appStyles } from '@/constants/app-styles'
import { t } from '@/constants/copy'
import { formatKurus } from '@/features/track/track-url'
import { useSavedWallet } from '@/features/wallet/use-saved-wallet'
import { shortAddress } from '@/features/wallet/wallet-logic'
import { explorerTx } from './refunds-api'
import { formatDiff, formatUsdc, Market, Payout, totals, worth } from './refunds-logic'
import { useMarket, usePayouts, useUsdcBalance } from './use-refunds'

const muted = { color: '#555555' } as const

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
      <View style={[appStyles.stack, { padding: 8 }]}>
        <EmptyState title={t.refunds.empty} hint={t.refunds.signInFirst} />
        <AppButton kind="secondary" onPress={() => router.navigate('/settings')} title={t.refunds.openSettings} />
      </View>
    )
  }

  const list = payouts.data ?? []
  return (
    <ScrollView
      contentContainerStyle={[appStyles.stack, { gap: 16, paddingVertical: 16 }]}
      refreshControl={<RefreshControl onRefresh={onRefresh} refreshing={refreshing} />}
    >
      <WalletCard balance={balance.data} failed={balance.isError} saved={saved} />

      {payouts.isPending ? (
        <ActivityIndicator />
      ) : payouts.isError ? (
        <Text style={appStyles.textDanger}>{t.refunds.readFailed}</Text>
      ) : list.length === 0 ? (
        <EmptyState title={t.refunds.empty} hint={t.refunds.hint} />
      ) : (
        <>
          <WorthCard failed={market.isError} market={market.data ?? null} payouts={list} />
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
    <View style={[appStyles.card, appStyles.stack, { padding: 16 }]}>
      <Text style={muted}>{t.refunds.balanceTitle}</Text>
      {saved === undefined ? (
        <ActivityIndicator />
      ) : saved === null ? (
        <Text>{t.refunds.noWallet}</Text>
      ) : (
        <>
          <Text style={{ fontSize: 28, fontWeight: '700' }}>
            {balance !== undefined ? formatUsdc(balance) : failed ? '—' : '…'}
          </Text>
          {failed ? <Text style={appStyles.textDanger}>{t.refunds.balanceFailed}</Text> : null}
          <Text style={muted}>{shortAddress(saved)}</Text>
        </>
      )}
    </View>
  )
}

function WorthCard({ failed, market, payouts }: { failed: boolean; market: Market | null; payouts: Payout[] }) {
  const sum = totals(payouts, market)
  return (
    <View style={[appStyles.card, appStyles.stack, { padding: 16 }]}>
      <Text style={muted}>{t.refunds.totalTitle}</Text>
      <Text style={{ fontSize: 22, fontWeight: '700' }}>{formatUsdc(sum.usdc)}</Text>
      <Text style={appStyles.title}>{t.refunds.worthTitle}</Text>
      {market && sum.nowKurus !== null ? (
        <>
          <Text style={muted}>{t.refunds.worthHint}</Text>
          {sum.thenKurus !== null ? <Line label={t.refunds.worthThen} value={formatKurus(sum.thenKurus)} /> : null}
          <Line label={t.refunds.worthNow} value={formatKurus(sum.nowKurus)} strong />
          {sum.diffKurus !== null ? <Verdict diffKurus={sum.diffKurus} /> : null}
          <Text style={muted}>{t.refunds.rateNow.replace('{rate}', formatKurus(market.kurus_per_usdc))}</Text>
          <Attribution market={market} />
        </>
      ) : failed ? (
        <Text style={muted}>{t.refunds.worthUnavailable}</Text>
      ) : (
        <ActivityIndicator />
      )}
    </View>
  )
}

function PayoutRow({ market, payout }: { market: Market | null; payout: Payout }) {
  const w = market ? worth(payout, market) : null
  return (
    <View style={[appStyles.card, appStyles.stack, { padding: 12 }]}>
      <Text numberOfLines={2} style={{ fontWeight: '600' }}>
        {payout.title ?? t.refunds.unknownProduct}
      </Text>
      <Text style={muted}>{t.refunds.paidOn.replace('{date}', localDate(payout.createdAt))}</Text>
      <Line label="USDC" value={formatUsdc(payout.amountUsdc)} strong />
      {w ? (
        <>
          {w.thenKurus !== null ? <Line label={t.refunds.worthThen} value={formatKurus(w.thenKurus)} /> : null}
          <Line label={t.refunds.worthNow} value={formatKurus(w.nowKurus)} />
          {w.diffKurus !== null ? <Verdict diffKurus={w.diffKurus} /> : null}
        </>
      ) : null}
      {payout.tx ? (
        <Pressable accessibilityRole="link" onPress={() => void Linking.openURL(explorerTx(payout.tx!))}>
          <Text style={appStyles.textSuccess}>{t.refunds.viewTx}</Text>
        </Pressable>
      ) : null}
    </View>
  )
}

function Line({ label, strong, value }: { label: string; strong?: boolean; value: string }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
      <Text style={muted}>{label}</Text>
      <Text style={{ fontWeight: strong ? '700' : '400' }}>{value}</Text>
    </View>
  )
}

function Verdict({ diffKurus }: { diffKurus: number }) {
  const diff = formatDiff(diffKurus, formatKurus).replace(/^[+−]/, '')
  if (diffKurus === 0) return <Text style={muted}>{t.refunds.worthSame}</Text>
  return diffKurus > 0 ? (
    <Text style={[appStyles.textSuccess, { fontWeight: '600' }]}>{t.refunds.worthGain.replace('{diff}', diff)}</Text>
  ) : (
    <Text style={[appStyles.textDanger, { fontWeight: '600' }]}>{t.refunds.worthLoss.replace('{diff}', diff)}</Text>
  )
}

/** "Data by CoinGecko", linked, on every view that shows its numbers (CoinGecko's attribution guide). */
function Attribution({ market }: { market: Market }) {
  return (
    <Pressable accessibilityRole="link" onPress={() => void Linking.openURL(market.attribution.url)}>
      <Text style={[muted, { fontSize: 12, textDecorationLine: 'underline' }]}>{market.attribution.text}</Text>
    </Pressable>
  )
}

/** "07.12.2026" in the phone's own day. */
function localDate(at: string): string {
  const d = new Date(at)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()}`
}
