// Push on payout (docs/INTERFACES.md §15), the app side:
// - after sign-in, ask for permission, get this phone's Expo push token and save it
// - show a push while the app is open too
// - a tap on a refund push opens the Refunds tab (also when the tap started the app)
// Every step can fail (no permission, no EAS project id in a dev build, no network). Then the app
// just goes on without push, and the Refunds screen still shows payouts on its next refresh.
import AsyncStorage from '@react-native-async-storage/async-storage'
import Constants from 'expo-constants'
import * as Notifications from 'expo-notifications'
import { useRouter } from 'expo-router'
import { useEffect, useRef } from 'react'
import { AppState, Platform } from 'react-native'
import { supabase, useSession } from '@/utils/supabase'
import { saveToken, signOutAndForget } from './push-api'
import { easProjectId, isRefundPush } from './push-logic'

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

async function registerForPush(askPermission: boolean, isCurrentSession: () => boolean): Promise<boolean> {
  if (!supabase) return false

  // Without a project id there's no token to get, so don't ask for permission for nothing.
  const projectId = easProjectId(Constants)
  if (!projectId) return false

  const permission = await Notifications.getPermissionsAsync()
  const granted = permission.status === 'granted'
  if (!isCurrentSession() || (!granted && (!askPermission || !permission.canAskAgain))) return false

  // Android 13+ needs a channel before prompting. The agent sends on "default".
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'İadeler',
      importance: Notifications.AndroidImportance.HIGH,
    })
  }
  if (!isCurrentSession()) return false
  if (!granted && (await Notifications.requestPermissionsAsync()).status !== 'granted') return false

  if (!isCurrentSession()) return false
  const { data: token } = await Notifications.getExpoPushTokenAsync({ projectId })
  return isCurrentSession() && saveToken(supabase, AsyncStorage, token)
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

    async function register(askPermission: boolean) {
      if (pending || registered) return
      pending = true
      try {
        registered = await registerForPush(askPermission, () => active)
      } catch (error) {
        console.warn('push: register', error instanceof Error ? error.message : String(error))
      } finally {
        pending = false
      }
    }

    void register(true)
    const subscription = AppState.addEventListener('change', (state) => {
      // The shopper may have enabled notifications from Android's Settings.
      if (state === 'active') void register(false)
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
