// The app's one Supabase client (docs/INTERFACES.md §15). It only ever holds the public anon key
// and the user's own session, which is kept on the device in AsyncStorage. Sign-in (email code,
// §7) and every feature that reads or writes Supabase use this client.
import AsyncStorage from '@react-native-async-storage/async-storage'
import { createClient, Session, SupabaseClient } from '@supabase/supabase-js'
import { useEffect, useState } from 'react'
import { AppState } from 'react-native'

export const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL ?? ''
export const SUPABASE_ANON_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? ''

/** Null when the build has no Supabase settings (see mobile/.env.example). */
export const supabase: SupabaseClient | null =
  SUPABASE_URL && SUPABASE_ANON_KEY
    ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
        auth: { storage: AsyncStorage, autoRefreshToken: true, persistSession: true, detectSessionInUrl: false },
      })
    : null

// Refresh the session only while the app is in front, as Supabase recommends for React Native.
if (supabase) {
  AppState.addEventListener('change', (state) => {
    if (state === 'active') supabase.auth.startAutoRefresh()
    else supabase.auth.stopAutoRefresh()
  })
}

/** The signed-in session, kept current. `undefined` while it's still loading from storage. */
export function useSession(): Session | null | undefined {
  const [session, setSession] = useState<Session | null | undefined>(supabase ? undefined : null)
  useEffect(() => {
    if (!supabase) return
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = supabase.auth.onAuthStateChange((_event, next) => setSession(next))
    return () => data.subscription.unsubscribe()
  }, [])
  return session
}
