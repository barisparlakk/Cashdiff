// Full-screen payout celebration moment: fires once per newly paid refund with a success haptic,
// TL + USDC amounts, and a direct Solana Explorer link. Mounted once at the root layout.
import AsyncStorage from '@react-native-async-storage/async-storage'
import * as Haptics from 'expo-haptics'
import * as Notifications from 'expo-notifications'
import { useEffect, useRef, useState } from 'react'
import { Linking, Modal, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { AppButton } from '@/components/app-button'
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
  payoutTlKurus,
  reconcileSeenRefunds,
  seenRefundsStorageKey,
} from './payout-celebration-logic'
import { explorerTx } from './refunds-api'
import { formatUsdc, Market, Payout } from './refunds-logic'
import { useMarket, usePayouts } from './use-refunds'

export function PayoutCelebrationModal({
  market,
  onDismiss,
  payout,
}: {
  market: Market | null | undefined
  onDismiss: () => void
  payout: Payout | null
}) {
  const { colors, ui } = useTheme()
  const payoutId = payout?.policyId ?? null

  useEffect(() => {
    if (!payoutId) return
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {})
  }, [payoutId])

  if (!payout) return null

  const kurus = payoutTlKurus(payout, market)
  const usdcText = formatUsdc(payout.amountUsdc)
  const headlineAmount = kurus !== null ? formatKurus(kurus) : usdcText
  const headline = t.celebration.headline.replace('{amount}', headlineAmount)

  return (
    <Modal animationType="fade" onRequestClose={onDismiss} statusBarTranslucent visible>
      <SafeAreaView
        style={[ui.screen, { justifyContent: 'space-between', paddingHorizontal: 24, paddingVertical: 20 }]}
      >
        <View style={{ alignItems: 'center', paddingTop: 8 }}>
          <Wordmark size={20} />
        </View>

        <View style={{ alignItems: 'center', gap: 18 }}>
          <View
            style={{
              alignItems: 'center',
              backgroundColor: colors.accentSoft,
              borderRadius: 52,
              height: 104,
              justifyContent: 'center',
              width: 104,
            }}
          >
            <View
              style={{
                alignItems: 'center',
                backgroundColor: colors.accent,
                borderRadius: 36,
                height: 72,
                justifyContent: 'center',
                width: 72,
              }}
            >
              <AppIcon color={colors.accentText} name="check" size={36} />
            </View>
          </View>

          <Text style={[ui.label, { color: colors.accentEmphasis, textAlign: 'center' }]}>{t.celebration.eyebrow}</Text>

          <Text
            style={{
              color: colors.text,
              fontFamily: brandFont,
              fontSize: 36,
              letterSpacing: -0.6,
              lineHeight: 42,
              textAlign: 'center',
            }}
          >
            {headline}
          </Text>

          {kurus !== null ? (
            <View
              style={{
                backgroundColor: colors.accentSoft,
                borderColor: colors.accent,
                borderRadius: 999,
                borderWidth: 1,
                paddingHorizontal: 16,
                paddingVertical: 7,
              }}
            >
              <Text style={{ color: colors.accentEmphasis, fontFamily: brandFont, fontSize: 16 }}>{usdcText}</Text>
            </View>
          ) : null}

          {payout.title ? (
            <Text numberOfLines={2} style={[ui.strong, { textAlign: 'center' }]}>
              {payout.title}
            </Text>
          ) : null}

          <Text style={[ui.muted, { maxWidth: 320, textAlign: 'center' }]}>{t.celebration.subtitle}</Text>
        </View>

        <View style={{ gap: 10, paddingBottom: 8 }}>
          {payout.tx ? (
            <AppButton
              icon="externalLink"
              kind="secondary"
              onPress={() => void Linking.openURL(explorerTx(payout.tx!))}
              title={t.celebration.viewExplorer}
            />
          ) : null}
          <AppButton onPress={onDismiss} title={t.celebration.done} />
        </View>
      </SafeAreaView>
    </Modal>
  )
}

type StorageState = { status: 'idle' | 'loading' | 'ready' | 'error'; userId: string | null }

/**
 * Watches the signed-in user's payouts (via polling and foreground payout push notifications)
 * and queues a full-screen celebration once per newly paid refund.
 */
export function PayoutCelebrationWatcher({ userId }: { userId: string | null }) {
  const { visible: welcomeVisible } = useWelcome()
  const payouts = usePayouts(userId)
  const market = useMarket(payouts.data)
  const { refetch: refetchPayouts } = payouts

  const [storage, setStorage] = useState<StorageState>({ status: 'idle', userId: null })
  const [queue, setQueue] = useState<Payout[]>([])
  const seenRef = useRef<string[] | null>(null)
  const pushedIdsRef = useRef<Set<string>>(new Set())

  // Load previously celebrated refund IDs whenever the signed-in user changes.
  useEffect(() => {
    setQueue([])
    seenRef.current = null
    pushedIdsRef.current = new Set()

    if (!userId) {
      setStorage({ status: 'idle', userId: null })
      return
    }

    let active = true
    setStorage({ status: 'loading', userId })

    AsyncStorage.getItem(seenRefundsStorageKey(userId))
      .then((raw) => {
        if (!active) return
        seenRef.current = parseSeenRefundIds(raw)
        setStorage({ status: 'ready', userId })
      })
      .catch(() => {
        if (!active) return
        // Storage unavailable: fail silently rather than popping up old refunds.
        setStorage({ status: 'error', userId })
      })

    return () => {
      active = false
    }
  }, [userId])

  // If a payout push arrives while the app is open, immediately refetch payouts so celebration shows right away.
  useEffect(() => {
    if (!userId || !Notifications.addNotificationReceivedListener) return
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
    if (!userId || storage.status !== 'ready' || storage.userId !== userId) return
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
  }, [payouts.data, storage.status, storage.userId, userId])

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
