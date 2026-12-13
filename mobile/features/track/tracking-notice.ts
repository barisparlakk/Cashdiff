// "Tracking started" (#127): a local notification once a shared purchase is protected. It's the
// short notice that CashDiff now watches this one product for 30 days, and nothing else: we never
// read other apps or their notifications (KVKK). Local, so it doesn't depend on FCM or the agent.
// Sent only on `accepted`: a rejected request must never say tracking started.
import * as Notifications from 'expo-notifications'
import { Platform } from 'react-native'
import { t } from '@/constants/copy'

/** The notice text for a product, with a fallback when the name isn't known yet. */
export function noticeBody(title: string | null): string {
  return t.track.noticeBody.replace('{product}', title?.trim() || t.track.noticeProduct)
}

/**
 * Shows the notice. Asks for notification permission right at this first-protection moment, and
 * registers the Expo push token once granted so future refund payouts arrive via push too.
 * Every failure is swallowed: the screen already says "Korunuyor", so the notice is a bonus.
 */
export async function notifyTrackingStarted(title: string | null): Promise<void> {
  try {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('default', {
        name: t.tabs.refunds,
        importance: Notifications.AndroidImportance.HIGH,
      })
    }
    let { status } = await Notifications.getPermissionsAsync()
    if (status !== 'granted') status = (await Notifications.requestPermissionsAsync()).status
    if (status !== 'granted') return
    await Notifications.scheduleNotificationAsync({
      content: { title: t.track.noticeTitle, body: noticeBody(title), data: { type: 'tracking' } },
      trigger: null,
    })
    // Now that permission is granted, register the push token for future payout pushes.
    const { registerForPush } = await import('@/features/push/push-register')
    void registerForPush(false, () => true).catch(() => {})
  } catch (e) {
    console.warn('tracking notice', e instanceof Error ? e.message : String(e))
  }
}
