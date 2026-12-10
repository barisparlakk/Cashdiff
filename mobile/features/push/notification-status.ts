// Notification permission display logic for Settings: pure rules, tested without native modules.

export type NotificationPermissionState = 'granted' | 'denied' | 'undetermined'

/** Maps Expo's permission status string into the three UI states Settings displays. */
export function normalizePermissionStatus(status: string | null | undefined): NotificationPermissionState {
  if (status === 'granted') return 'granted'
  if (status === 'denied') return 'denied'
  return 'undetermined'
}
