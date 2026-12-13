// Full-screen payout celebration moment: fires once per newly paid refund with a success haptic,
// TL + USDC amounts, and a direct Solana Explorer link. Mounted once at the root layout.
import AsyncStorage from '@react-native-async-storage/async-storage'
import * as Haptics from 'expo-haptics'
import * as Notifications from 'expo-notifications'
import { useEffect, useRef, useState } from 'react'
import { Linking, Modal, ScrollView, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { AppButton } from '@/components/app-button'
import { CoinGeckoAttribution } from '@/components/coingecko-attribution'
import { AppIcon } from '@/components/app-icon'
import { Wordmark } from '@/components/wordmark'
import { t } from '@/constants/copy'
import { brandFont } from '@/constants/theme'
import { isRefundPush, refundPushPolicyId } from '@/features/push/push-logic'
import { useTheme } from '@/features/theme/theme-provider'
import { formatKurus } from '@/features/track/track-url'
import { useWelcome } from '@/features/welcome/welcome-provider'
import { useSession } from '@/utils/supabase'
import {
  parseSeenRefundIds,
  PREVIEW_REFUND,
  payoutTlKurus,
  reconcileSeenRefunds,
  seenRefundsStorageKey,
} from './payout-celebration-logic'
import { explorerTx } from './refunds-api'
import { formatUsdc, Market, Payout } from './refunds-logic'
import { useMarket, usePayouts } from './use-refunds'

/** "Örnek iade": sample numbers, nothing real. Never a queue entry, a seen-marker or a history row. */
function previewPayout(): Payout {
  return {
    policyId: 'preview',
    amountUsdc: PREVIEW_REFUND.amountUsdc,
    createdAt: '',
    tx: null,
    title: t.celebration.previewProduct,
    store: 'demo',
  }
}

/**
 * The celebration screen. In `preview` mode it shows a sample refund instead: no success haptic, no
 * Explorer button, and nothing is read or written (the Watcher below is what stores and queues).
 */
export function PayoutCelebrationModal({
  market,
  onDismiss,
  payout,
  preview = false,
}: {
  market?: Market | null
  onDismiss: () => void
  payout?: Payout | null
  preview?: boolean
}) {
  const { colors, ui } = useTheme()
  const shown = preview ? previewPayout() : (payout ?? null)
  const payoutId = preview ? null : (shown?.policyId ?? null)

  useEffect(() => {
    if (!payoutId) return
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {})
  }, [payoutId])

  if (!shown) return null

  const kurus = preview ? PREVIEW_REFUND.diffKurus : payoutTlKurus(shown, market)
  const usdcText = formatUsdc(shown.amountUsdc)
  const headlineAmount = kurus !== null ? formatKurus(kurus) : usdcText
  const headline = (preview ? t.celebration.previewHeadline : t.celebration.headline).replace(
    '{amount}',
    headlineAmount,
  )

  return (
    <Modal animationType="fade" onRequestClose={onDismiss} statusBarTranslucent visible>
      <SafeAreaView style={ui.screen}>
        <ScrollView
          contentContainerStyle={{
            flexGrow: 1,
            justifyContent: 'space-between',
            paddingHorizontal: 16,
            paddingVertical: 20,
            gap: 24,
          }}
        >
          <View style={{ alignItems: 'center', paddingTop: 8 }}>
            <Wordmark size={20} />
          </View>

          <View style={{ alignItems: 'center', gap: 18 }}>
            <View style={[ui.hero, { alignItems: 'center', alignSelf: 'stretch', gap: 14, paddingVertical: 24 }]}>
              <View
                style={{
                  alignItems: 'center',
                  backgroundColor: colors.accentChip,
                  borderRadius: 52,
                  height: 104,
                  justifyContent: 'center',
                  width: 104,
                }}
              >
                <View
                  style={{
                    alignItems: 'center',
                    backgroundColor: colors.navy,
                    borderRadius: 36,
                    height: 72,
                    justifyContent: 'center',
                    width: 72,
                  }}
                >
                  <AppIcon color={colors.yellow} name="check" size={36} />
                </View>
              </View>

              <Text style={[ui.heroLabel, { textAlign: 'center' }]}>
                {preview ? t.celebration.previewTitle : t.celebration.eyebrow}
              </Text>

              <Text
                style={{
                  color: colors.navy,
                  fontFamily: brandFont,
                  fontSize: 36,
                  fontVariant: ['tabular-nums'],
                  letterSpacing: -1,
                  lineHeight: 42,
                  textAlign: 'center',
                }}
              >
                {headline}
              </Text>

              {kurus !== null ? (
                <View
                  style={{
                    backgroundColor: colors.navy,
                    borderRadius: 999,
                    paddingHorizontal: 16,
                    paddingVertical: 7,
                  }}
                >
                  <Text style={[ui.amount, { color: colors.yellow }]}>
                    {preview ? t.celebration.previewUsdc.replace('{usdc}', usdcText.replace(' USDC', '')) : usdcText}
                  </Text>
                </View>
              ) : null}
            </View>

            {!preview && kurus !== null && market?.attribution ? (
              <CoinGeckoAttribution attribution={market.attribution} />
            ) : null}
            {shown.title ? (
              <Text numberOfLines={2} style={[ui.strong, { textAlign: 'center' }]}>
                {shown.title}
              </Text>
            ) : null}

            {preview ? (
              <>
                <Text style={[ui.text, { textAlign: 'center' }]}>
                  {t.celebration.previewPaid} {formatKurus(PREVIEW_REFUND.paidKurus)} · {t.celebration.previewNow}{' '}
                  {formatKurus(PREVIEW_REFUND.nowKurus)}
                </Text>
                <View style={{ backgroundColor: colors.surfaceRaised, borderRadius: 14, padding: 12 }}>
                  <Text style={[ui.strong, { maxWidth: 320, textAlign: 'center' }]}>{t.celebration.previewNote}</Text>
                </View>
              </>
            ) : (
              <Text style={[ui.muted, { maxWidth: 320, textAlign: 'center' }]}>{t.celebration.subtitle}</Text>
            )}
          </View>

          <View style={{ gap: 10, paddingBottom: 8 }}>
            {!preview && shown.tx ? (
              <AppButton
                icon="externalLink"
                kind="secondary"
                onPress={() => void Linking.openURL(explorerTx(shown.tx!))}
                title={t.celebration.viewExplorer}
              />
            ) : null}
            <AppButton onPress={onDismiss} title={t.celebration.done} />
          </View>
        </ScrollView>
      </SafeAreaView>
    </Modal>
  )
}

/**
 * Watches the signed-in user's payouts (via polling and foreground payout push notifications)
 * and queues a full-screen celebration once per newly paid refund.
 */
export function PayoutCelebrationWatcher({ userId }: { userId: string | null }) {
  // A different account gets a fresh queue before any previous payout can render.
  return userId ? <AccountCelebrations key={userId} userId={userId} /> : null
}

function AccountCelebrations({ userId }: { userId: string }) {
  const { visible: welcomeVisible } = useWelcome()
  const payouts = usePayouts(userId)
  const market = useMarket(payouts.data)
  const { refetch: refetchPayouts } = payouts

  const [ready, setReady] = useState(false)
  const [queue, setQueue] = useState<Payout[]>([])
  const seenRef = useRef<string[] | null>(null)
  const pushedIdsRef = useRef<Set<string>>(new Set())

  // Load previously celebrated refund IDs whenever the signed-in user changes.
  useEffect(() => {
    let active = true
    AsyncStorage.getItem(seenRefundsStorageKey(userId))
      .then((raw) => {
        if (!active) return
        seenRef.current = parseSeenRefundIds(raw)
        setReady(true)
      })
      .catch(() => {
        // Keep celebrations disabled if we cannot tell old refunds from new ones.
      })

    return () => {
      active = false
    }
  }, [userId])

  // If a payout push arrives while the app is open, immediately refetch payouts so celebration shows right away.
  useEffect(() => {
    if (!Notifications.addNotificationReceivedListener) return
    const subscription = Notifications.addNotificationReceivedListener((notification) => {
      const data = notification.request.content.data
      if (!isRefundPush(data)) return
      const policyId = refundPushPolicyId(data)
      if (policyId) pushedIdsRef.current.add(policyId)
      void refetchPayouts()
    })
    return () => subscription.remove()
  }, [userId, refetchPayouts])

  // Reconcile loaded payouts against seen IDs once storage is hydrated.
  useEffect(() => {
    if (!ready) return
    if (payouts.data === undefined) return

    const wasUninitialized = seenRef.current === null
    const { toCelebrate, nextSeenIds } = reconcileSeenRefunds({
      payouts: payouts.data,
      storedIds: seenRef.current,
      pushedPolicyIds: pushedIdsRef.current,
    })

    const prevCount = seenRef.current?.length ?? -1
    const changed = wasUninitialized || nextSeenIds.length !== prevCount
    seenRef.current = nextSeenIds

    if (changed) {
      void AsyncStorage.setItem(seenRefundsStorageKey(userId), JSON.stringify(nextSeenIds)).catch(() => {})
    }

    if (toCelebrate.length > 0) {
      for (const p of toCelebrate) pushedIdsRef.current.delete(p.policyId)
      setQueue((prev) => {
        const queuedIds = new Set(prev.map((item) => item.policyId))
        const fresh = toCelebrate.filter((item) => !queuedIds.has(item.policyId))
        return fresh.length > 0 ? [...prev, ...fresh] : prev
      })
    }
  }, [payouts.data, ready, userId])

  const activePayout = !welcomeVisible && !market.isLoading ? (queue[0] ?? null) : null

  return (
    <PayoutCelebrationModal
      market={market.data}
      onDismiss={() => setQueue((prev) => prev.slice(1))}
      payout={activePayout}
    />
  )
}

/** Mounted once in the root layout. Watches the active session's payouts for celebration moments. */
export function PayoutCelebrationHost() {
  const session = useSession()
  const userId = session?.user.id ?? null
  return <PayoutCelebrationWatcher userId={userId} />
}
