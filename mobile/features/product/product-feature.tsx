// The Product screen (docs/INTERFACES.md §15): "the price didn't drop, the lira did". One protected
// purchase's price history in lira and in dollars, from our own price reads and CoinGecko's USDC/TRY.
import { ActivityIndicator, Linking, Pressable, ScrollView, Text, View } from 'react-native'
import { AppButton } from '@/components/app-button'
import { CoinGeckoAttribution } from '@/components/coingecko-attribution'
import { Pill } from '@/components/pill'
import { ReceiptRow } from '@/components/receipt-row'
import { t } from '@/constants/copy'
import { useTheme } from '@/features/theme/theme-provider'
import { formatKurus } from '@/features/track/track-url'
import { PriceChart } from './price-chart'
import { formatPercent, formatUsd, protectionProgress, series, summarize } from './product-logic'
import { useMarketFor, useObservations, usePurchase } from './use-product'

export function ProductFeature({ policyId }: { policyId: string }) {
  const { colors, ui } = useTheme()
  const purchase = usePurchase(policyId)
  const observations = useObservations(purchase.data?.productId)
  const market = useMarketFor(observations.data)

  if (purchase.signedOut) {
    return (
      <View style={ui.content}>
        <Text style={ui.text}>{t.product.notFound}</Text>
      </View>
    )
  }
  if (purchase.isPending || (purchase.data && observations.isPending))
    return <ActivityIndicator color={colors.accent} style={{ marginTop: 24 }} />
  if (purchase.isError || observations.isError) {
    return (
      <View style={ui.content}>
        <Text style={ui.danger}>{t.product.readFailed}</Text>
        <AppButton
          kind="secondary"
          onPress={() => {
            void purchase.refetch()
            void observations.refetch()
          }}
          title={t.product.retry}
        />
      </View>
    )
  }
  const p = purchase.data
  if (!p)
    return (
      <View style={ui.content}>
        <Text style={ui.text}>{t.product.notFound}</Text>
      </View>
    )

  const obs = observations.data ?? []
  const latest = obs.length ? obs[obs.length - 1].price : null
  const points = market.data ? series(obs, market.data.history) : []
  const summary = summarize(points)

  const progress = p.status === 'active' && p.expiresAt ? protectionProgress(p.expiresAt) : null

  return (
    <ScrollView contentContainerStyle={ui.content}>
      <View style={ui.card}>
        <Text style={ui.h1}>{p.title ?? t.product.title}</Text>
        <View style={{ gap: 8 }}>
          <View style={[ui.row, { flexWrap: 'wrap', gap: 8 }]}>
            <Pill
              label={t.purchases.status[p.status]}
              tone={p.status === 'paid' ? 'yellow' : p.status === 'active' ? 'up' : 'muted'}
            />
            {progress ? (
              <Text style={ui.small}>{t.purchases.daysLeft.replace('{days}', String(progress.daysLeft))}</Text>
            ) : null}
          </View>
          {progress ? (
            <View style={{ backgroundColor: colors.surfaceRaised, borderRadius: 3, height: 5, overflow: 'hidden' }}>
              <View
                style={{ backgroundColor: colors.accent, height: 5, width: `${Math.round(progress.ratio * 100)}%` }}
              />
            </View>
          ) : null}
        </View>
        <View>
          <ReceiptRow label={t.product.yourPrice} value={formatKurus(p.purchasePrice)} />
          {latest !== null ? <ReceiptRow label={t.product.todayPrice} value={formatKurus(latest)} /> : null}
        </View>
        {p.url ? (
          <Pressable
            accessibilityRole="link"
            style={{ minHeight: 48, justifyContent: 'center' }}
            onPress={() => void Linking.openURL(p.url!)}
          >
            <Text style={ui.link}>{t.product.openStore}</Text>
          </Pressable>
        ) : null}
      </View>

      <View style={ui.card}>
        <Text style={ui.heroLabel}>{t.product.chartTitle}</Text>
        {obs.length === 0 ? (
          <Text style={ui.muted}>{t.product.notEnough}</Text>
        ) : market.isError ? (
          <Text style={ui.muted}>{t.product.rateUnavailable}</Text>
        ) : market.isPending ? (
          <ActivityIndicator color={colors.accent} />
        ) : !summary ? (
          <Text style={ui.muted}>{t.product.notEnough}</Text>
        ) : (
          <>
            <View style={{ gap: 6 }}>
              <Text style={ui.h1}>{t.product.verdict[summary.verdict]}</Text>
              <Text style={ui.small}>{t.product.since.replace('{date}', dayLabel(summary.first.day))}</Text>
            </View>
            <View style={ui.list}>
              <Change
                from={formatKurus(summary.first.kurus)}
                label={t.product.changeTry}
                percent={summary.tryChange}
                to={formatKurus(summary.last.kurus)}
              />
              <Change
                from={formatUsd(summary.first.microUsd)}
                label={t.product.changeUsd}
                percent={summary.usdChange}
                to={formatUsd(summary.last.microUsd)}
              />
            </View>
            <PriceChart points={points} tryLabel={t.product.tryLine} usdLabel={t.product.usdLine} />
            <Text style={ui.small}>{t.product.chartHint}</Text>
          </>
        )}
        {market.data ? <CoinGeckoAttribution attribution={market.data.attribution} /> : null}
      </View>
    </ScrollView>
  )
}

function Change(props: { from: string; label: string; percent: number; to: string }) {
  const { ui } = useTheme()
  return (
    <View style={[ui.row, ui.rule, { flexWrap: 'wrap' }]}>
      <View style={{ gap: 2, flexShrink: 1 }}>
        <Text style={ui.small}>{props.label}</Text>
        <Text style={ui.amount}>
          {props.from} → {props.to}
        </Text>
      </View>
      <Text style={[ui.h2, { marginLeft: 'auto' }]}>{formatPercent(props.percent)}</Text>
    </View>
  )
}

/** "2026-12-01" → "01.12.2026" */
function dayLabel(day: string): string {
  const [y, m, d] = day.split('-')
  return `${d}.${m}.${y}`
}
