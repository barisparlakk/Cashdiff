// What CashDiff watches, before sign-in (docs/INTERFACES.md §15, #127): real-store prices over the
// last 30 days, in lira and in dollars. Public data only (products, price reads, CoinGecko), so it
// works without an account and shows what the app does before anyone signs in.
import { ActivityIndicator, Linking, Pressable, Text, View } from 'react-native'
import { AppIcon } from '@/components/app-icon'
import { CoinGeckoAttribution } from '@/components/coingecko-attribution'
import { SectionTitle } from '@/components/section-title'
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

  if (watched.isPending || market.isPending) {
    return (
      <View style={[ui.card, { alignItems: 'center', flexDirection: 'row', gap: 12, paddingVertical: 16 }]}>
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
    <View style={{ gap: 10 }}>
      <View style={{ gap: 3, marginTop: 4 }}>
        <View style={ui.sectionRow}>
          <SectionTitle>{t.watched.title}</SectionTitle>
          <View style={ui.countBadge}>
            <Text style={ui.countText}>{list.length}</Text>
          </View>
        </View>
        <Text style={[ui.small, { paddingHorizontal: 2 }]}>{t.watched.hint}</Text>
      </View>
      <View style={[ui.card, { gap: 0, paddingHorizontal: 16, paddingVertical: 6 }]}>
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
          gap: 8,
          marginHorizontal: -6,
          paddingHorizontal: 6,
          paddingVertical: 13,
        },
        pressed && { backgroundColor: colors.surfaceRaised },
      ]}
    >
      <View style={{ alignItems: 'flex-start', flexDirection: 'row', gap: 12 }}>
        <View style={{ flex: 1, gap: 3 }}>
          <Text numberOfLines={2} style={ui.strong}>
            {s.product.title ?? t.product.title}
          </Text>
          <View style={{ alignItems: 'center', flexDirection: 'row', gap: 5 }}>
            <Text numberOfLines={1} style={ui.small}>
              {storeName}
            </Text>
            <AppIcon color={colors.faint} name="externalLink" size={11} />
          </View>
        </View>
        <Text style={[ui.amount, { flexShrink: 0, fontSize: 16 }]}>{formatKurus(s.last.kurus)}</Text>
      </View>

      <View style={{ alignItems: 'center', flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
        <ChangeChip
          dotColor={colors.chartTry}
          label={`${t.product.changeTry} ${formatPercent(s.tryChange)}`}
          textColor={colors.chartTry}
        />
        <ChangeChip
          dotColor={colors.chartUsd}
          label={`${t.product.changeUsd} ${formatPercent(s.usdChange)}`}
          textColor={colors.usdText}
        />
      </View>

      <Text style={[ui.small, s.verdict === 'real_drop' && { color: colors.up, fontWeight: '600' }]}>
        {t.product.verdict[s.verdict]}
      </Text>
    </Pressable>
  )
}

function ChangeChip({ dotColor, label, textColor }: { dotColor: string; label: string; textColor: string }) {
  const { colors } = useTheme()
  return (
    <View
      style={{
        alignItems: 'center',
        backgroundColor: colors.surfaceSubtle,
        borderRadius: 999,
        flexDirection: 'row',
        gap: 5,
        paddingHorizontal: 9,
        paddingVertical: 3,
      }}
    >
      <View style={{ backgroundColor: dotColor, borderRadius: 3, height: 6, width: 6 }} />
      <Text style={{ color: textColor, fontFamily: brandFont, fontSize: 13, fontVariant: ['tabular-nums'] }}>
        {label}
      </Text>
    </View>
  )
}
