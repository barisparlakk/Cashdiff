// The Refunds tab (docs/INTERFACES.md §15): prioritizes actual refund amounts and CoinGecko's
// "what your refund is really worth" context alongside the payout wallet's USDC balance.
import { useFocusEffect, useRouter } from 'expo-router'
import { useCallback, useEffect, useState } from 'react'
import { ActivityIndicator, Linking, Pressable, RefreshControl, ScrollView, Text, View } from 'react-native'
import { AppButton } from '@/components/app-button'
import { AppIcon } from '@/components/app-icon'
import { CoinGeckoAttribution } from '@/components/coingecko-attribution'
import { EmptyState } from '@/components/empty-state'
import { Pill } from '@/components/pill'
import { t } from '@/constants/copy'
import { brandFont } from '@/constants/theme'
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
      <View style={ui.content}>
        <EmptyState title={t.refunds.empty} hint={t.refunds.signInFirst} />
        <AppButton icon="wallet" onPress={() => router.navigate('/settings')} title={t.refunds.openSettings} />
      </View>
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
          <View style={[ui.row, { marginTop: 4 }]}>
            <Text style={ui.label}>{t.refunds.historyTitle}</Text>
            <Text style={ui.small}>{list.length}</Text>
          </View>
          <View style={[ui.card, { gap: 0, paddingHorizontal: 16, paddingVertical: 4 }]}>
            {list.map((p, idx) => (
              <View key={p.policyId}>
                {idx > 0 ? <View style={ui.divider} /> : null}
                <PayoutRow market={market.data ?? null} payout={p} />
              </View>
            ))}
          </View>
        </>
      ) : (
        <>
          <WalletCard balance={balance.data} failed={balance.isError} hero saved={saved} />
          {payouts.isPending ? (
            <ActivityIndicator color={colors.accent} />
          ) : payouts.isError ? (
            <View style={ui.card}>
              <Text style={ui.danger}>{t.refunds.readFailed}</Text>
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
      <Text style={ui.heroValue}>{formatUsdc(totalUsdc)}</Text>
      <View style={{ alignItems: 'center', flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        <Text style={ui.heroNote}>{t.refunds.confirmedCount.replace('{count}', String(count))}</Text>
        {nowKurus !== null ? (
          <Text style={[ui.heroNote, { fontWeight: '700' }]}>
            · {t.refunds.todayWorth.replace('{value}', formatKurus(nowKurus))}
          </Text>
        ) : null}
      </View>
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
  if (hero) {
    return (
      <View style={ui.hero}>
        <Text style={ui.heroLabel}>{t.refunds.balanceTitle}</Text>
        {saved === undefined ? (
          <ActivityIndicator color={colors.accentText} />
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

  return (
    <View style={[ui.card, { padding: 14 }]}>
      <View style={{ alignItems: 'center', flexDirection: 'row', gap: 12 }}>
        <View style={ui.iconTile}>
          <AppIcon color={colors.accentEmphasis} name="wallet" size={19} />
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={ui.small}>{t.refunds.balanceTitle}</Text>
          {saved === undefined ? (
            <ActivityIndicator color={colors.accent} size="small" />
          ) : saved === null ? (
            <Text style={ui.small}>{t.refunds.noWallet}</Text>
          ) : (
            <View style={{ alignItems: 'center', flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
              <Text style={ui.strong}>{shortAddress(saved)}</Text>
              <SeekerBadge wallet={saved} />
            </View>
          )}
        </View>
        {saved ? (
          <Text style={[ui.h2, { color: colors.accentEmphasis }]}>
            {balance !== undefined ? formatUsdc(balance) : failed ? '—' : '…'}
          </Text>
        ) : null}
      </View>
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
        <Text style={ui.h2}>{t.refunds.worthTitle}</Text>
        {market && sum.nowKurus !== null ? <Text style={ui.muted}>{t.refunds.worthHint}</Text> : null}
      </View>
      {market && sum.nowKurus !== null ? (
        <>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            {sum.thenKurus !== null ? <Box label={t.refunds.worthThen} value={formatKurus(sum.thenKurus)} /> : null}
            <Box highlight label={t.refunds.worthNow} value={formatKurus(sum.nowKurus)} />
          </View>
          {sum.diffKurus !== null ? <Verdict diffKurus={sum.diffKurus} /> : null}
          <View style={ui.divider} />
          <View style={[ui.row, { flexWrap: 'wrap' }]}>
            <Text style={ui.small}>{t.refunds.rateNow.replace('{rate}', formatKurus(market.kurus_per_usdc))}</Text>
            <CoinGeckoAttribution attribution={market.attribution} />
          </View>
        </>
      ) : failed ? (
        <Text style={ui.muted}>{t.refunds.worthUnavailable}</Text>
      ) : (
        <ActivityIndicator color={colors.accent} />
      )}
    </View>
  )
}

function PayoutRow({ market, payout }: { market: Market | null; payout: Payout }) {
  const { colors, ui } = useTheme()
  const w = market ? worth(payout, market) : null
  return (
    <View style={{ gap: 6, paddingVertical: 12 }}>
      <View style={[ui.row, { alignItems: 'center' }]}>
        <Text numberOfLines={1} style={[ui.strong, { flex: 1 }]}>
          {payout.title ?? t.refunds.unknownProduct}
        </Text>
        <Text style={{ color: colors.accentEmphasis, fontFamily: brandFont, fontSize: 16 }}>
          {formatUsdc(payout.amountUsdc)}
        </Text>
      </View>

      <View style={[ui.row, { flexWrap: 'wrap', gap: 6 }]}>
        <View style={{ alignItems: 'center', flexDirection: 'row', gap: 8 }}>
          <Text style={ui.small}>{t.refunds.paidOn.replace('{date}', localDate(payout.createdAt))}</Text>
          {payout.tx ? (
            <Pressable
              accessibilityLabel={t.refunds.viewTx}
              accessibilityRole="link"
              onPress={() => void Linking.openURL(explorerTx(payout.tx!))}
              style={({ pressed }) => ({
                alignItems: 'center',
                flexDirection: 'row',
                gap: 3,
                opacity: pressed ? 0.65 : 1,
              })}
            >
              <Text style={[ui.link, { fontSize: 12 }]}>{t.refunds.viewTx}</Text>
              <AppIcon color={colors.link} name="externalLink" size={12} />
            </Pressable>
          ) : null}
        </View>
        {w ? (
          <View style={{ alignItems: 'center', flexDirection: 'row', gap: 4 }}>
            {w.thenKurus !== null ? (
              <>
                <Text style={ui.small}>{formatKurus(w.thenKurus)}</Text>
                <Text style={ui.small}>→</Text>
              </>
            ) : null}
            <Text style={[ui.small, { color: colors.text, fontWeight: '700' }]}>{formatKurus(w.nowKurus)}</Text>
          </View>
        ) : null}
      </View>

      {w && w.diffKurus !== null ? <Verdict diffKurus={w.diffKurus} /> : null}
    </View>
  )
}

function Box({ highlight, label, value }: { highlight?: boolean; label: string; value: string }) {
  const { colors, ui } = useTheme()
  return (
    <View
      style={{
        backgroundColor: highlight ? colors.accentSoft : colors.surfaceSubtle,
        borderColor: highlight ? colors.accent : colors.line,
        borderRadius: 14,
        borderWidth: 1,
        flex: 1,
        gap: 4,
        padding: 12,
      }}
    >
      <Text style={ui.small}>{label}</Text>
      <Text style={[ui.h2, { color: highlight ? colors.accentEmphasis : colors.text }]}>{value}</Text>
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
