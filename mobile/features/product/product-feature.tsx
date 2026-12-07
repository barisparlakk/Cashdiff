// The Product screen (docs/INTERFACES.md §15): "the price didn't drop, the lira did". One protected
// purchase's price history in lira and in dollars, from our own price reads and CoinGecko's USDC/TRY.
import { ActivityIndicator, Linking, Pressable, ScrollView, Text, View } from 'react-native'
import { AppButton } from '@/components/app-button'
import { CoinGeckoAttribution } from '@/components/coingecko-attribution'
import { appStyles } from '@/constants/app-styles'
import { t } from '@/constants/copy'
import { formatKurus } from '@/features/track/track-url'
import { PriceChart, TRY_COLOR, USD_COLOR } from './price-chart'
import { formatPercent, formatUsd, series, summarize } from './product-logic'
import { useMarketFor, useObservations, usePurchase } from './use-product'

const muted = { color: '#555555' } as const

export function ProductFeature({ policyId }: { policyId: string }) {
  const purchase = usePurchase(policyId)
  const observations = useObservations(purchase.data?.productId)
  const market = useMarketFor(observations.data)

  if (purchase.isPending || (purchase.data && observations.isPending))
    return <ActivityIndicator style={{ marginTop: 24 }} />
  if (purchase.isError || observations.isError) {
    return (
      <View style={[appStyles.stack, { padding: 16 }]}>
        <Text style={appStyles.textDanger}>{t.product.readFailed}</Text>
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
  if (!p) return <Text style={{ padding: 16 }}>{t.product.notFound}</Text>

  const obs = observations.data ?? []
  const latest = obs.length ? obs[obs.length - 1].price : null
  const points = market.data ? series(obs, market.data.history) : []
  const summary = summarize(points)

  return (
    <ScrollView contentContainerStyle={[appStyles.stack, { gap: 16, padding: 8, paddingVertical: 16 }]}>
      <View style={[appStyles.card, appStyles.stack, { padding: 16 }]}>
        <Text style={{ fontSize: 18, fontWeight: '700' }}>{p.title ?? t.product.title}</Text>
        <Text style={appStyles.textSuccess}>{t.purchases.status[p.status]}</Text>
        <Row label={t.product.yourPrice} value={formatKurus(p.purchasePrice)} />
        {latest !== null ? <Row label={t.product.todayPrice} value={formatKurus(latest)} strong /> : null}
        {p.url ? (
          <Pressable accessibilityRole="link" onPress={() => void Linking.openURL(p.url!)}>
            <Text style={appStyles.textSuccess}>{t.product.openStore}</Text>
          </Pressable>
        ) : null}
      </View>

      <View style={[appStyles.card, appStyles.stack, { padding: 16 }]}>
        <Text style={appStyles.title}>{t.product.chartTitle}</Text>
        {market.isError ? (
          <Text style={muted}>{t.product.rateUnavailable}</Text>
        ) : market.isPending ? (
          <ActivityIndicator />
        ) : !summary ? (
          <Text style={muted}>{t.product.notEnough}</Text>
        ) : (
          <>
            <Text style={{ fontSize: 16, fontWeight: '600' }}>{t.product.verdict[summary.verdict]}</Text>
            <Text style={muted}>{t.product.since.replace('{date}', dayLabel(summary.first.day))}</Text>
            <Change
              color={TRY_COLOR}
              from={formatKurus(summary.first.kurus)}
              label={t.product.changeTry}
              percent={summary.tryChange}
              to={formatKurus(summary.last.kurus)}
            />
            <Change
              color={USD_COLOR}
              from={formatUsd(summary.first.microUsd)}
              label={t.product.changeUsd}
              percent={summary.usdChange}
              to={formatUsd(summary.last.microUsd)}
            />
            <PriceChart points={points} tryLabel={t.product.tryLine} usdLabel={t.product.usdLine} />
            <Text style={[muted, { fontSize: 12 }]}>{t.product.chartHint}</Text>
          </>
        )}
        {market.data ? <CoinGeckoAttribution attribution={market.data.attribution} /> : null}
      </View>
    </ScrollView>
  )
}

function Row({ label, strong, value }: { label: string; strong?: boolean; value: string }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
      <Text style={muted}>{label}</Text>
      <Text style={{ fontWeight: strong ? '700' : '400' }}>{value}</Text>
    </View>
  )
}

function Change(props: { color: string; from: string; label: string; percent: number; to: string }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
      <Text style={muted}>{props.label}</Text>
      <Text>
        {props.from} → {props.to}{' '}
        <Text style={{ color: props.color, fontWeight: '700' }}>{formatPercent(props.percent)}</Text>
      </Text>
    </View>
  )
}

/** "2026-12-01" → "01.12.2026" */
function dayLabel(day: string): string {
  const [y, m, d] = day.split('-')
  return `${d}.${m}.${y}`
}
