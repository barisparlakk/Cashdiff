// What CashDiff watches, before sign-in (docs/INTERFACES.md §15, #127): real-store prices over the
// last 30 days, in lira and in dollars. Public data only (products, price reads, CoinGecko), so it
// works without an account and shows what the app does before anyone signs in.
import { ActivityIndicator, Linking, Pressable, Text, View } from 'react-native'
import { AppIcon } from '@/components/app-icon'
import { CoinGeckoAttribution } from '@/components/coingecko-attribution'
import { t } from '@/constants/copy'
import { brandFont } from '@/constants/theme'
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
      <View style={{ gap: 2, marginTop: 4 }}>
        <Text style={ui.label}>{t.watched.title}</Text>
        <Text style={ui.small}>{t.watched.hint}</Text>
      </View>
      <View style={[ui.card, { gap: 0, paddingHorizontal: 14, paddingVertical: 4 }]}>
        {list.map((s, idx) => (
          <View key={s.product.id}>
            {idx > 0 ? <View style={ui.divider} /> : null}
            <WatchedRow summary={s} />
          </View>
        ))}
      </View>
      <View style={{ alignItems: 'flex-end' }}>
        <CoinGeckoAttribution attribution={market.data.attribution} />
      </View>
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
      style={({ pressed }) => [
        {
          borderRadius: 12,
          gap: 6,
          marginHorizontal: -6,
          paddingHorizontal: 6,
          paddingVertical: 12,
        },
        pressed && { backgroundColor: colors.surfaceRaised },
      ]}
    >
      <View style={{ alignItems: 'center', flexDirection: 'row', gap: 12 }}>
        <View style={ui.iconTile}>
          <AppIcon color={colors.muted} name="tag" size={18} />
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <Text numberOfLines={1} style={ui.strong}>
            {s.product.title ?? t.product.title}
          </Text>
          <Text style={ui.small}>{storeName}</Text>
        </View>
        <View style={{ alignItems: 'flex-end', gap: 2 }}>
          <Text style={{ color: colors.text, fontFamily: brandFont, fontSize: 16 }}>{formatKurus(s.last.kurus)}</Text>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Text style={[ui.small, { color: colors.chartTry, fontWeight: '600' }]}>
              {t.product.changeTry} {formatPercent(s.tryChange)}
            </Text>
            <Text style={[ui.small, { color: colors.usdText, fontWeight: '600' }]}>
              {t.product.changeUsd} {formatPercent(s.usdChange)}
            </Text>
          </View>
        </View>
      </View>
      <Text style={[ui.small, { marginLeft: 54 }]}>{t.product.verdict[s.verdict]}</Text>
    </Pressable>
  )
}
