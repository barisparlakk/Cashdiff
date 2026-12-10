// Push on payout (docs/INTERFACES.md §15), the app side:
// - never prompts on app launch; only silently registers the push token when permission is already
//   granted (e.g. after first purchase acceptance, Settings opt-in, or returning from Android Settings)
// - shows a push while the app is open too
// - a tap on a refund push opens the Refunds tab (also when the tap started the app)
import AsyncStorage from '@react-native-async-storage/async-storage'
import * as Notifications from 'expo-notifications'
import { useRouter } from 'expo-router'
import { useEffect, useRef } from 'react'
import { AppState } from 'react-native'
import { supabase, useSession } from '@/utils/supabase'
import { signOutAndForget } from './push-api'
import { isRefundPush } from './push-logic'
import { registerForPush } from './push-register'

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
})

/** Sign out from Settings: deletes this phone's push token first (§15). */
export function signOutAndForgetPush(): Promise<void> {
  return supabase ? signOutAndForget(supabase, AsyncStorage) : Promise.resolve()
}

/** Mounted once in the root layout. Renders nothing. */
export function PushRegistrar() {
  const session = useSession()
  const router = useRouter()
  const userId = session?.user.id ?? null
  const handledTap = useRef<string | null>(null)

  useEffect(() => {
    if (!userId) return
    let active = true
    let pending = false
    let registered = false

    async function register() {
      if (pending || registered) return
      pending = true
      try {
        registered = await registerForPush(false, () => active)
      } catch (error) {
        console.warn('push: register', error instanceof Error ? error.message : String(error))
      } finally {
        pending = false
      }
    }

    // Never prompt on app launch; register silently if permission is already granted.
    void register()
    const subscription = AppState.addEventListener('change', (state) => {
      // The shopper may have enabled notifications from Android's Settings.
      if (state === 'active') void register()
    })
    return () => {
      active = false
      subscription.remove()
    }
  }, [userId])

  // Covers a tap while the app runs and the tap that launched it.
  const response = Notifications.useLastNotificationResponse()
  useEffect(() => {
    if (!response || handledTap.current === response.notification.request.identifier) return
    handledTap.current = response.notification.request.identifier
    if (isRefundPush(response.notification.request.content.data)) {
      router.navigate('/refunds')
    }
  }, [response, router])

  return null
}
