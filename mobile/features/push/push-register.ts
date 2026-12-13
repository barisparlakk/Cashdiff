// Push token registration helpers kept free of top-level side effects so other modules (Settings,
// tracking-notice) can import them without invoking Notifications.setNotificationHandler at import time.
import AsyncStorage from '@react-native-async-storage/async-storage'
import Constants from 'expo-constants'
import * as Notifications from 'expo-notifications'
import { Platform } from 'react-native'
import { t } from '@/constants/copy'
import { supabase } from '@/utils/supabase'
import { normalizePermissionStatus, type NotificationPermissionState } from './notification-status'
import { saveToken } from './push-api'
import { easProjectId } from './push-logic'

/** Android 13+ needs a channel before showing a permission prompt or notification. */
export async function ensureAndroidNotificationChannel(): Promise<void> {
  if (Platform.OS !== 'android') return
  await Notifications.setNotificationChannelAsync('default', {
    name: t.tabs.refunds,
    importance: Notifications.AndroidImportance.HIGH,
  })
}

export async function registerForPush(askPermission: boolean, isCurrentSession: () => boolean): Promise<boolean> {
  if (!supabase) return false

  // Without a project id there's no token to get, so don't ask for permission for nothing.
  const projectId = easProjectId(Constants)
  if (!projectId) return false

  const permission = await Notifications.getPermissionsAsync()
  const granted = permission.status === 'granted'
  if (!isCurrentSession() || (!granted && (!askPermission || !permission.canAskAgain))) return false

  await ensureAndroidNotificationChannel()
  if (!isCurrentSession()) return false
  if (!granted && (await Notifications.requestPermissionsAsync()).status !== 'granted') return false

  if (!isCurrentSession()) return false
  const { data: token } = await Notifications.getExpoPushTokenAsync({ projectId })
  return isCurrentSession() && saveToken(supabase, AsyncStorage, token)
}

/** Explicit opt-in from Settings: prompts for OS permission and saves the push token if granted. */
export async function requestNotificationPermissionAndRegister(): Promise<NotificationPermissionState> {
  await ensureAndroidNotificationChannel()
  const res = await Notifications.requestPermissionsAsync()
  const status = normalizePermissionStatus(res.status)
  if (status === 'granted') {
    try {
      await registerForPush(false, () => true)
    } catch (error) {
      console.warn('push: register', error instanceof Error ? error.message : String(error))
    }
  }
  return status
}
