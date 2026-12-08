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
import { Platform } from 'react-native'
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

async function registerForPush(): Promise<void> {
  if (!supabase) return
  // Android 13+ shows the permission prompt only once a channel exists, so create it first.
  // The agent sends on channel "default".
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'İadeler',
      importance: Notifications.AndroidImportance.HIGH,
    })
  }
  // Without a project id there's no token to get, so don't ask for permission for nothing.
  const projectId = easProjectId(Constants)
  if (!projectId) return console.warn('push: no EAS project id in this build (run `eas init`)')

  let { status } = await Notifications.getPermissionsAsync()
  if (status !== 'granted') status = (await Notifications.requestPermissionsAsync()).status
  if (status !== 'granted') return

  const { data: token } = await Notifications.getExpoPushTokenAsync({ projectId })
  await saveToken(supabase, AsyncStorage, token)
}

/** Mounted once in the root layout. Renders nothing. */
export function PushRegistrar() {
  const session = useSession()
  const router = useRouter()
  const userId = session?.user.id ?? null
  const registeredFor = useRef<string | null>(null)
  const handledTap = useRef<string | null>(null)

  useEffect(() => {
    // Sign-out deleted the token, so the next sign-in (even the same account) registers again.
    if (!userId) registeredFor.current = null
    if (!userId || registeredFor.current === userId) return
    registeredFor.current = userId
    registerForPush().catch((e) => console.warn('push: register', e instanceof Error ? e.message : String(e)))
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
