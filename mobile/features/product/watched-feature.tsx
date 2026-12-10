// What CashDiff watches, before sign-in (docs/INTERFACES.md §15, #127): real-store prices over the
// last 30 days, in lira and in dollars. Public data only (products, price reads, CoinGecko), so it
// works without an account and shows what the app does before anyone signs in.
import { ActivityIndicator, Linking, Pressable, Text, View } from 'react-native'
import { CoinGeckoAttribution } from '@/components/coingecko-attribution'
import { t } from '@/constants/copy'
import { useTheme } from '@/features/theme/theme-provider'
import { formatKurus } from '@/features/track/track-url'
import { formatPercent, watchedSummaries, WatchedSummary } from './product-logic'
import { useWatched } from './use-product'

/** How many products to show; the view has every real-store product with two days of reads. */
export const WATCHED_SHOWN = 12

export function WatchedList() {
  const { colors, ui } = useTheme()
  const { watched, market } = useWatched()

  if (watched.isPending || market.isPending) return <ActivityIndicator color={colors.accent} />
  // Without rows or rates there's nothing honest to show; the rest of the tab still works.
  if (watched.isError || market.isError || !watched.data || !market.data) return null
  const list = watchedSummaries(watched.data, market.data.history).slice(0, WATCHED_SHOWN)
  if (list.length === 0) return null

  return (
    <View style={{ gap: 10 }}>
      <Text style={[ui.label, { marginTop: 6 }]}>{t.watched.title}</Text>
      <Text style={ui.muted}>{t.watched.hint}</Text>
      {list.map((s) => (
        <WatchedRow key={s.product.id} summary={s} />
      ))}
      <CoinGeckoAttribution attribution={market.data.attribution} />
    </View>
  )
}

function WatchedRow({ summary: s }: { summary: WatchedSummary }) {
  const { colors, ui } = useTheme()
  return (
    <Pressable
      accessibilityRole="link"
      onPress={() => void Linking.openURL(s.product.url)}
      style={({ pressed }) => [ui.card, pressed && { backgroundColor: colors.surfaceRaised }]}
    >
      <Text numberOfLines={2} style={ui.h3}>
        {s.product.title ?? t.product.title}
      </Text>
      <View style={ui.row}>
        <Text style={ui.muted}>
          {t.watched.store[s.product.store as keyof typeof t.watched.store] ?? s.product.store}
        </Text>
        <Text style={ui.strong}>{formatKurus(s.last.kurus)}</Text>
      </View>
      <View style={[ui.row, { justifyContent: 'flex-start', gap: 16 }]}>
        <Text style={[ui.small, { color: colors.chartTry, fontWeight: '600' }]}>
          {t.product.changeTry} {formatPercent(s.tryChange)}
        </Text>
        <Text style={[ui.small, { color: colors.usdText, fontWeight: '600' }]}>
          {t.product.changeUsd} {formatPercent(s.usdChange)}
        </Text>
      </View>
      <Text style={ui.small}>{t.product.verdict[s.verdict]}</Text>
    </Pressable>
  )
}
