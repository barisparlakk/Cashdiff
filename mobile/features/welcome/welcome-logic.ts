// First-launch welcome rules: pure helpers, tested without React or native modules.

export const WELCOME_STORAGE_KEY = 'cashdiff.welcome.v1'
export const WELCOME_CARD_COUNT = 3

/** True when AsyncStorage recorded that the user already completed or skipped the welcome cards. */
export function isWelcomeSeen(raw: string | null | undefined): boolean {
  return raw === '1' || raw === 'true'
}

/**
 * True when an opening URL targets the Protect/share-to-track flow (e.g. `cashdiff://track?...`,
 * universal links to `/track`, or expo-share-intent share links). Dev-client launcher URLs return false.
 */
export function isTrackDeepLinkUrl(url: string | null | undefined): boolean {
  if (!url) return false
  const trimmed = url.trim()
  if (!trimmed) return false
  try {
    const parsed = new URL(trimmed)
    const protocol = parsed.protocol.toLowerCase()
    const host = parsed.host.toLowerCase()
    const path = parsed.pathname.toLowerCase()

    if (host === 'expo-development-client' && !/\/--\/track(\/|$)/.test(path)) {
      return false
    }

    if (protocol === 'cashdiff:') {
      if (host === 'track' || /^\/track(\/|$)/.test(path)) return true
      if (host.startsWith('dataurl=') || parsed.searchParams.has('dataUrl') || parsed.searchParams.has('shareKey')) {
        return true
      }
      return false
    }

    return /^\/(--\/)?track(\/|$)/.test(path)
  } catch {
    return /^cashdiff:\/\/\/?track([/?#]|$)/i.test(trimmed)
  }
}

/**
 * True when the app was opened from a deep link or share intent so welcome should be skipped
 * for this launch (and shown next time instead).
 */
export function isDeepLinkEntry(opts: {
  hasShareIntent?: boolean
  initialUrl?: string | null
  pathname?: string | null
}): boolean {
  if (opts.hasShareIntent) return true
  if (opts.pathname && /^\/track(\/|$)/i.test(opts.pathname)) return true
  return isTrackDeepLinkUrl(opts.initialUrl)
}

export function clampWelcomeStep(step: number, count = WELCOME_CARD_COUNT): number {
  if (!Number.isFinite(step)) return 0
  return Math.max(0, Math.min(count - 1, Math.round(step)))
}
