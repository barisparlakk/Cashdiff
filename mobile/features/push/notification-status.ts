// Notification permission display logic for Settings: pure rules, tested without native modules.

export type NotificationPermissionState = 'granted' | 'denied' | 'undetermined'

/** Maps Expo's permission status string into the three UI states Settings displays. */
export function normalizePermissionStatus(status: string | null | undefined): NotificationPermissionState {
  if (status === 'granted') return 'granted'
  if (status === 'denied') return 'denied'
  return 'undetermined'
}

/** True when the app can still show the OS permission prompt instead of sending the user to OS settings. */
export function canPromptForPermission(
  status: NotificationPermissionState,
  canAskAgain: boolean | null | undefined,
): boolean {
  return status === 'undetermined' && canAskAgain !== false
}
