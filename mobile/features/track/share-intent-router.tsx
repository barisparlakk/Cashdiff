import { useRouter } from 'expo-router'
import { useShareIntentContext } from 'expo-share-intent'
import { useEffect } from 'react'

/**
 * When a store app shares a product to CashDiff (Android SEND, text/plain), open the track screen
 * with what was shared. Mounted once in the root layout, inside ShareIntentProvider.
 */
export function ShareIntentRouter() {
  const { hasShareIntent, shareIntent, resetShareIntent } = useShareIntentContext()
  const router = useRouter()

  useEffect(() => {
    if (!hasShareIntent) return
    const shared = shareIntent.webUrl || shareIntent.text || ''
    router.push({ pathname: '/track', params: { url: shared } })
    resetShareIntent()
  }, [hasShareIntent, shareIntent, resetShareIntent, router])

  return null
}
