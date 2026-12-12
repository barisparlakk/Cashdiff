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
      <ScrollView contentContainerStyle={ui.content}>
        <View style={ui.card}>
          <View
            style={{
              alignItems: 'center',
              backgroundColor: colors.accentSoft,
              borderRadius: 14,
              height: 44,
              justifyContent: 'center',
              width: 44,
            }}
          >
            <AppIcon color={colors.accentEmphasis} name="wallet" size={22} />
          </View>
          <View style={{ gap: 6 }}>
            <Text style={ui.h2}>{t.refunds.empty}</Text>
            <Text style={ui.muted}>{t.refunds.signInFirst}</Text>
          </View>
          <AppButton icon="wallet" onPress={() => router.navigate('/settings')} title={t.refunds.openSettings} />
        </View>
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
          <View style={[ui.sectionRow, { marginTop: 2 }]}>
            <Text style={ui.label}>{t.refunds.historyTitle}</Text>
            <View style={ui.countBadge}>
              <Text style={ui.countText}>{list.length}</Text>
            </View>
          </View>
          <View style={[ui.card, { gap: 0, paddingHorizontal: 16, paddingVertical: 6 }]}>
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
            <View style={[ui.card, { alignItems: 'center', flexDirection: 'row', gap: 12, paddingVertical: 18 }]}>
              <ActivityIndicator color={colors.accent} />
              <Text style={[ui.muted, { flex: 1 }]}>{t.refunds.loading}</Text>
            </View>
          ) : payouts.isError ? (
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
                <Text style={[ui.danger, { flex: 1 }]}>{t.refunds.readFailed}</Text>
              </View>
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
  const { colors, ui } = useTheme()
  return (
    <View style={ui.hero}>
      <View style={ui.row}>
        <Text style={ui.heroLabel}>{t.refunds.totalTitle}</Text>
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
          <AppIcon color={colors.accentText} name="check" size={16} />
        </View>
      </View>
      <Text adjustsFontSizeToFit minimumFontScale={0.75} numberOfLines={1} style={ui.heroValue}>
        {formatUsdc(totalUsdc)}
      </Text>
      <View style={{ backgroundColor: colors.accentLine, height: 1, marginVertical: 2 }} />
      <View style={{ alignItems: 'center', flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        <View
          style={{
            backgroundColor: colors.accentChip,
            borderRadius: 999,
            paddingHorizontal: 10,
            paddingVertical: 4,
          }}
        >
          <Text style={[ui.heroNote, { fontVariant: ['tabular-nums'] }]}>
            {t.refunds.confirmedCount.replace('{count}', String(count))}
          </Text>
        </View>
        {nowKurus !== null ? (
          <Text style={[ui.heroNote, { fontVariant: ['tabular-nums'], fontWeight: '700' }]}>
            {t.refunds.todayWorth.replace('{value}', formatKurus(nowKurus))}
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
        <View style={ui.row}>
          <Text style={ui.heroLabel}>{t.refunds.balanceTitle}</Text>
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
            <AppIcon color={colors.accentText} name="wallet" size={16} />
          </View>
        </View>
        {saved === undefined ? (
          <View style={{ alignItems: 'flex-start', paddingVertical: 8 }}>
            <ActivityIndicator color={colors.accentText} />
          </View>
        ) : saved === null ? (
          <Text style={[ui.heroNote, { fontSize: 15, lineHeight: 21 }]}>{t.refunds.noWallet}</Text>
        ) : (
          <>
            <Text adjustsFontSizeToFit minimumFontScale={0.75} numberOfLines={1} style={ui.heroValue}>
              {balance !== undefined ? formatUsdc(balance) : failed ? '—' : '…'}
            </Text>
            {failed ? (
              <View style={{ alignItems: 'center', flexDirection: 'row', gap: 6 }}>
                <AppIcon color={colors.accentText} name="alert" size={15} />
                <Text style={[ui.heroNote, { flex: 1, fontWeight: '700' }]}>{t.refunds.balanceFailed}</Text>
              </View>
            ) : null}
            <View style={{ backgroundColor: colors.accentLine, height: 1, marginVertical: 2 }} />
            <View style={{ alignItems: 'center', flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              <View
                style={{
                  backgroundColor: colors.accentChip,
                  borderRadius: 999,
                  paddingHorizontal: 10,
                  paddingVertical: 4,
                }}
              >
                <Text style={[ui.heroNote, { fontVariant: ['tabular-nums'] }]}>{shortAddress(saved)}</Text>
              </View>
              <SeekerBadge wallet={saved} />
            </View>
          </>
        )}
      </View>
    )
  }

  return (
    <View style={[ui.card, { gap: 10, padding: 15 }]}>
      <View style={{ alignItems: 'center', flexDirection: 'row', gap: 12 }}>
        <View style={[ui.iconTile, { backgroundColor: colors.accentSoft }]}>
          <AppIcon color={colors.accentEmphasis} name="wallet" size={19} />
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={ui.small}>{t.refunds.balanceTitle}</Text>
          {saved === undefined ? (
            <View style={{ alignItems: 'flex-start', paddingTop: 2 }}>
              <ActivityIndicator color={colors.accent} size="small" />
            </View>
          ) : saved === null ? (
            <Text style={ui.muted}>{t.refunds.noWallet}</Text>
          ) : (
            <Text style={[ui.strong, { fontVariant: ['tabular-nums'] }]}>{shortAddress(saved)}</Text>
          )}
        </View>
        {saved ? (
          <Text
            style={{
              color: colors.accentEmphasis,
              flexShrink: 0,
              fontFamily: brandFont,
              fontSize: 19,
              fontVariant: ['tabular-nums'],
            }}
          >
            {balance !== undefined ? formatUsdc(balance) : failed ? '—' : '…'}
          </Text>
        ) : null}
      </View>
      {saved ? <SeekerBadge wallet={saved} /> : null}
      {failed ? (
        <View style={{ alignItems: 'center', flexDirection: 'row', gap: 8 }}>
          <AppIcon color={colors.down} name="alert" size={15} />
          <Text style={[ui.danger, { flex: 1 }]}>{t.refunds.balanceFailed}</Text>
        </View>
      ) : null}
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
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
            {sum.thenKurus !== null ? <Box label={t.refunds.worthThen} value={formatKurus(sum.thenKurus)} /> : null}
            <Box highlight label={t.refunds.worthNow} value={formatKurus(sum.nowKurus)} />
          </View>
          {sum.diffKurus !== null ? <Verdict diffKurus={sum.diffKurus} /> : null}
          <View style={ui.divider} />
          <View style={[ui.row, { flexWrap: 'wrap', gap: 8 }]}>
            <Text style={[ui.small, { fontVariant: ['tabular-nums'] }]}>
              {t.refunds.rateNow.replace('{rate}', formatKurus(market.kurus_per_usdc))}
            </Text>
            <CoinGeckoAttribution attribution={market.attribution} />
          </View>
        </>
      ) : failed ? (
        <View
          style={{
            alignItems: 'center',
            backgroundColor: colors.surfaceSubtle,
            borderColor: colors.line,
            borderRadius: 12,
            borderWidth: 1,
            flexDirection: 'row',
            gap: 10,
            paddingHorizontal: 12,
            paddingVertical: 10,
          }}
        >
          <AppIcon color={colors.muted} name="alert" size={16} />
          <Text style={[ui.muted, { flex: 1 }]}>{t.refunds.worthUnavailable}</Text>
        </View>
      ) : (
        <View style={{ alignItems: 'center', flexDirection: 'row', gap: 10, paddingVertical: 4 }}>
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
  const hasFooter = Boolean((w && w.diffKurus !== null) || payout.tx)
  return (
    <View style={{ gap: 10, paddingVertical: 14 }}>
      <View style={{ alignItems: 'flex-start', flexDirection: 'row', gap: 12 }}>
        <View style={{ flex: 1, gap: 3 }}>
          <Text numberOfLines={2} style={ui.strong}>
            {payout.title ?? t.refunds.unknownProduct}
          </Text>
          <Text style={ui.small}>{t.refunds.paidOn.replace('{date}', localDate(payout.createdAt))}</Text>
        </View>
        <Text
          style={{
            color: colors.accentEmphasis,
            flexShrink: 0,
            fontFamily: brandFont,
            fontSize: 17,
            fontVariant: ['tabular-nums'],
          }}
        >
          {formatUsdc(payout.amountUsdc)}
        </Text>
      </View>

      {w ? (
        <View
          style={{
            alignItems: 'center',
            backgroundColor: colors.surfaceSubtle,
            borderColor: colors.line,
            borderRadius: 12,
            borderWidth: 1,
            flexDirection: 'row',
            flexWrap: 'wrap',
            gap: 6,
            paddingHorizontal: 11,
            paddingVertical: 8,
          }}
        >
          {w.thenKurus !== null ? (
            <>
              <Text style={[ui.small, { fontVariant: ['tabular-nums'] }]}>{formatKurus(w.thenKurus)}</Text>
              <Text style={[ui.small, { color: colors.faint }]}>→</Text>
            </>
          ) : null}
          <Text style={[ui.small, { color: colors.text, fontVariant: ['tabular-nums'], fontWeight: '700' }]}>
            {formatKurus(w.nowKurus)}
          </Text>
        </View>
      ) : null}

      {hasFooter ? (
        <View
          style={{
            alignItems: 'center',
            flexDirection: 'row',
            flexWrap: 'wrap',
            gap: 8,
            justifyContent: 'space-between',
          }}
        >
          {w && w.diffKurus !== null ? <Verdict diffKurus={w.diffKurus} /> : <View />}
          {payout.tx ? (
            <Pressable
              accessibilityLabel={t.refunds.viewTx}
              accessibilityRole="link"
              hitSlop={8}
              onPress={() => void Linking.openURL(explorerTx(payout.tx!))}
              style={({ pressed }) => ({
                alignItems: 'center',
                flexDirection: 'row',
                gap: 4,
                opacity: pressed ? 0.65 : 1,
                paddingVertical: 2,
              })}
            >
              <Text style={[ui.link, { fontSize: 12 }]}>{t.refunds.viewTx}</Text>
              <AppIcon color={colors.link} name="externalLink" size={12} />
            </Pressable>
          ) : null}
        </View>
      ) : null}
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
        gap: 5,
        minWidth: 130,
        padding: 13,
      }}
    >
      <Text style={[ui.small, { fontWeight: '600' }]}>{label}</Text>
      <Text
        adjustsFontSizeToFit
        minimumFontScale={0.78}
        numberOfLines={1}
        style={[ui.h2, { color: highlight ? colors.accentEmphasis : colors.text, fontVariant: ['tabular-nums'] }]}
      >
        {value}
      </Text>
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
