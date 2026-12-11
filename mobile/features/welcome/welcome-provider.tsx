// Welcome state provider: shows the 3-card welcome once on first launch, skips when opened from
// a deep link or share intent (so it shows next time), and lets Settings replay it on demand.
import AsyncStorage from '@react-native-async-storage/async-storage'
import { createContext, PropsWithChildren, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { Linking } from 'react-native'
import { isDeepLinkEntry, isTrackDeepLinkUrl, isWelcomeSeen, WELCOME_STORAGE_KEY } from './welcome-logic'
import { WelcomeModal } from './welcome-modal'

export interface WelcomeContextValue {
  visible: boolean
  replayWelcome: () => void
  dismissWelcome: () => void
}

const defaultWelcome: WelcomeContextValue = {
  visible: false,
  replayWelcome: () => {},
  dismissWelcome: () => {},
}

const WelcomeContext = createContext<WelcomeContextValue>(defaultWelcome)

export function WelcomeProvider({
  children,
  hasShareIntent = false,
  initialPathname = null,
  initialUrl,
}: PropsWithChildren<{
  hasShareIntent?: boolean
  initialPathname?: string | null
  initialUrl?: string | null
}>) {
  const [visible, setVisible] = useState(false)
  const [sessionKey, setSessionKey] = useState(0)
  const replayedRef = useRef(false)
  const shareRef = useRef(hasShareIntent)
  const pathnameRef = useRef(initialPathname)

  useEffect(() => {
    shareRef.current = hasShareIntent
    pathnameRef.current = initialPathname
  }, [hasShareIntent, initialPathname])

  useEffect(() => {
    let active = true

    async function checkFirstLaunch() {
      let raw: string | null = null
      try {
        raw = await AsyncStorage.getItem(WELCOME_STORAGE_KEY)
      } catch {
        // Storage unavailable: never block the app.
        return
      }
      if (!active || isWelcomeSeen(raw)) return

      let url: string | null = null
      if (initialUrl !== undefined) {
        url = initialUrl
      } else {
        try {
          url = (await Linking.getInitialURL()) ?? null
        } catch {
          url = null
        }
      }
      if (!active) return

      if (
        isDeepLinkEntry({
          hasShareIntent: shareRef.current,
          initialUrl: url,
          pathname: pathnameRef.current,
        })
      ) {
        // Opened via deep link or share intent: let Protect open immediately and show welcome next time.
        return
      }

      replayedRef.current = false
      setVisible(true)
    }

    void checkFirstLaunch()
    return () => {
      active = false
    }
  }, [initialUrl])

  // If a share intent or track deep link arrives while the auto-shown welcome is open, step aside
  // without marking welcome as seen so it appears on the next regular launch.
  useEffect(() => {
    if (!visible || replayedRef.current) return
    if (isDeepLinkEntry({ hasShareIntent, pathname: initialPathname })) {
      setVisible(false)
    }
  }, [hasShareIntent, initialPathname, visible])

  useEffect(() => {
    const subscription = Linking.addEventListener('url', ({ url }) => {
      if (!replayedRef.current && isTrackDeepLinkUrl(url)) {
        setVisible(false)
      }
    })
    return () => subscription.remove()
  }, [])

  const dismissWelcome = useCallback(() => {
    setVisible(false)
    replayedRef.current = false
    void AsyncStorage.setItem(WELCOME_STORAGE_KEY, '1').catch(() => {})
  }, [])

  const replayWelcome = useCallback(() => {
    replayedRef.current = true
    setSessionKey((k) => k + 1)
    setVisible(true)
  }, [])

  const value = useMemo<WelcomeContextValue>(
    () => ({ visible, replayWelcome, dismissWelcome }),
    [visible, replayWelcome, dismissWelcome],
  )

  return (
    <WelcomeContext.Provider value={value}>
      {children}
      <WelcomeModal key={sessionKey} onDismiss={dismissWelcome} visible={visible} />
    </WelcomeContext.Provider>
  )
}

export function useWelcome(): WelcomeContextValue {
  return useContext(WelcomeContext)
}
