// Push on payout (docs/INTERFACES.md §15): saving and forgetting this phone's Expo push token.
// The token is saved with the user's own session through register_push_token(), and remembered on
// the phone so sign-out can delete it while the session still exists (RLS needs it).
import type { SupabaseClient } from '@supabase/supabase-js'

export const TOKEN_KEY = 'cashdiff.pushToken'

export type KeyValue = {
  getItem: (key: string) => Promise<string | null>
  setItem: (key: string, value: string) => Promise<void>
  removeItem: (key: string) => Promise<void>
}

/** Saves the token for the signed-in user. Returns false (and logs) when it couldn't. */
export async function saveToken(db: SupabaseClient, storage: KeyValue, token: string): Promise<boolean> {
  const { error } = await db.rpc('register_push_token', { token })
  if (error) {
    console.warn('push: register token', error.message)
    return false
  }
  await storage.setItem(TOKEN_KEY, token)
  return true
}

/**
 * Sign-out: forget this phone's token first, then end the session on this device only (§7).
 * A failed delete never blocks sign-out. A token left behind is moved by the next sign-in, or
 * deleted by the agent when Expo says it's gone.
 */
export async function signOutAndForget(db: SupabaseClient, storage: KeyValue): Promise<void> {
  try {
    const token = await storage.getItem(TOKEN_KEY)
    if (token) {
      const { error } = await db.from('push_tokens').delete().eq('expo_token', token)
      if (error) console.warn('push: delete token', error.message)
      await storage.removeItem(TOKEN_KEY)
    }
  } catch (e) {
    console.warn('push: forget token', e instanceof Error ? e.message : String(e))
  }
  await db.auth.signOut({ scope: 'local' })
}
