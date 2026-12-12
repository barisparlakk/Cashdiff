// The Product screen (docs/INTERFACES.md §15): "the price didn't drop, the lira did". One protected
// purchase's price history in lira and in dollars, from our own price reads and CoinGecko's USDC/TRY.
import { ActivityIndicator, Linking, Pressable, ScrollView, Text, View } from 'react-native'
import { AppButton } from '@/components/app-button'
import { CoinGeckoAttribution } from '@/components/coingecko-attribution'
import { Pill } from '@/components/pill'
import { t } from '@/constants/copy'
import { brandFont } from '@/constants/theme'
import { useTheme } from '@/features/theme/theme-provider'
import { formatKurus } from '@/features/track/track-url'
import { PriceChart } from './price-chart'
import { formatPercent, formatUsd, series, summarize } from './product-logic'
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

  return (
    <ScrollView contentContainerStyle={ui.content}>
      <View style={ui.card}>
        <Pill
          label={t.purchases.status[p.status]}
          tone={p.status === 'paid' ? 'yellow' : p.status === 'active' ? 'up' : 'muted'}
        />
        <Text style={ui.h2}>{p.title ?? t.product.title}</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 4 }}>
          <Stat label={t.product.yourPrice} value={formatKurus(p.purchasePrice)} />
          {latest !== null ? <Stat highlight label={t.product.todayPrice} value={formatKurus(latest)} /> : null}
        </View>
        {p.url ? (
          <Pressable
            accessibilityRole="link"
            style={{ minHeight: 44, justifyContent: 'center' }}
            onPress={() => void Linking.openURL(p.url!)}
          >
            <Text style={ui.link}>{t.product.openStore} ›</Text>
          </Pressable>
        ) : null}
      </View>

      <View style={ui.card}>
        <Text style={ui.label}>{t.product.chartTitle}</Text>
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
            <Text style={ui.h2}>{t.product.verdict[summary.verdict]}</Text>
            <Text style={ui.small}>{t.product.since.replace('{date}', dayLabel(summary.first.day))}</Text>
            <View style={{ gap: 8, marginVertical: 4 }}>
              <Change
                color={colors.chartTry}
                from={formatKurus(summary.first.kurus)}
                label={t.product.changeTry}
                percent={summary.tryChange}
                to={formatKurus(summary.last.kurus)}
              />
              <Change
                color={colors.usdText}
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

function Stat({ highlight, label, value }: { highlight?: boolean; label: string; value: string }) {
  const { colors, ui } = useTheme()
  return (
    <View
      style={{
        backgroundColor: highlight ? colors.accent : colors.surfaceSubtle,
        borderRadius: 14,
        flexBasis: 138,
        flexGrow: 1,
        gap: 4,
        padding: 12,
      }}
    >
      <Text style={{ color: highlight ? colors.accentText : colors.muted, fontSize: 12, fontWeight: '600' }}>
        {label}
      </Text>
      <Text
        adjustsFontSizeToFit
        minimumFontScale={0.8}
        numberOfLines={1}
        style={[ui.h2, { color: highlight ? colors.accentText : colors.text }]}
      >
        {value}
      </Text>
    </View>
  )
}

function Change(props: { color: string; from: string; label: string; percent: number; to: string }) {
  const { colors, ui } = useTheme()
  return (
    <View style={[ui.row, { flexWrap: 'wrap', backgroundColor: colors.surfaceSubtle, borderRadius: 12, padding: 12 }]}>
      <View style={{ gap: 2, flexShrink: 1 }}>
        <Text style={ui.small}>{props.label}</Text>
        <Text style={ui.text}>
          {props.from} → {props.to}
        </Text>
      </View>
      <Text style={{ color: props.color, fontFamily: brandFont, fontSize: 18 }}>{formatPercent(props.percent)}</Text>
    </View>
  )
}

/** "2026-12-01" → "01.12.2026" */
function dayLabel(day: string): string {
  const [y, m, d] = day.split('-')
  return `${d}.${m}.${y}`
}
