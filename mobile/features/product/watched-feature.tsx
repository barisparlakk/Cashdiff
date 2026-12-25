// What CashDiff watches, before sign-in (docs/INTERFACES.md §15, #127): real-store prices over the
// last 30 days, in lira and in dollars. Public data only (products, price reads, CoinGecko), so it
// works without an account and shows what the app does before anyone signs in.
import { ActivityIndicator, Linking, Pressable, Text, View } from 'react-native'
import { CoinGeckoAttribution } from '@/components/coingecko-attribution'
import { SectionTitle } from '@/components/section-title'
import { t } from '@/constants/copy'
import { fonts } from '@/constants/theme'
import { useTheme } from '@/features/theme/theme-provider'
import { formatKurus } from '@/features/track/track-url'
import { formatPercent, watchedSummaries, WatchedSummary } from './product-logic'
import { useWatched } from './use-product'

/** How many products to show; the view has every real-store product with two days of reads. */
export const WATCHED_SHOWN = 12

export function WatchedList() {
  const { colors, ui } = useTheme()
  const { watched, market } = useWatched()

  if (watched.isPending || market.isPending) {
    return (
      <View style={{ alignItems: 'center', flexDirection: 'row', gap: 12 }}>
        <ActivityIndicator color={colors.accent} />
        <Text style={[ui.muted, { flex: 1 }]}>{t.watched.loading}</Text>
      </View>
    )
  }
  // Without rows or rates there's nothing honest to show; the rest of the tab still works.
  if (watched.isError || market.isError || !watched.data || !market.data) return null
  const list = watchedSummaries(watched.data, market.data.history).slice(0, WATCHED_SHOWN)
  if (list.length === 0) return null

  return (
    <View style={{ gap: 12 }}>
      <View style={{ gap: 4 }}>
        <SectionTitle>{t.watched.title}</SectionTitle>
        <Text style={ui.small}>{t.watched.hint}</Text>
      </View>
      <View style={ui.list}>
        {list.map((s) => (
          <WatchedRow key={s.product.id} summary={s} />
        ))}
      </View>
      <CoinGeckoAttribution attribution={market.data.attribution} />
    </View>
  )
}

function WatchedRow({ summary: s }: { summary: WatchedSummary }) {
  const { colors, ui } = useTheme()
  const storeName = t.watched.store[s.product.store as keyof typeof t.watched.store] ?? s.product.store
  return (
    <Pressable
      accessibilityLabel={s.product.title ?? t.product.title}
      accessibilityRole="link"
      onPress={() => void Linking.openURL(s.product.url)}
      style={({ pressed }) => [ui.rule, { gap: 6 }, pressed && { backgroundColor: colors.surfaceSubtle }]}
    >
      <View style={{ alignItems: 'flex-start', flexDirection: 'row', gap: 12 }}>
        <View style={{ flex: 1, gap: 2 }}>
          <Text numberOfLines={2} style={ui.strong}>
            {s.product.title ?? t.product.title}
          </Text>
          <Text numberOfLines={1} style={ui.small}>
            {storeName}
          </Text>
        </View>
        <Text style={[ui.amount, { flexShrink: 0 }]}>{formatKurus(s.last.kurus)}</Text>
      </View>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 16 }}>
        <Text style={ui.small}>{`${t.product.changeTry} ${formatPercent(s.tryChange)}`}</Text>
        <Text style={ui.small}>{`${t.product.changeUsd} ${formatPercent(s.usdChange)}`}</Text>
      </View>

      <Text style={[ui.small, { color: colors.text }, s.verdict === 'real_drop' && { fontFamily: fonts.semibold }]}>
        {t.product.verdict[s.verdict]}
      </Text>
    </Pressable>
  )
}
