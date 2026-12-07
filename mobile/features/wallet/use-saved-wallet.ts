// The payout wallet saved on the user's row (users.wallet_address, docs/INTERFACES.md §6, §15).
// Read and written with the user's own session; RLS "update own wallet" allows only their row.
// The web dashboard and the extension write the same column.
import { useCallback, useEffect, useState } from 'react'
import { supabase } from '@/utils/supabase'
import { SaveError, saveErrorKind } from './wallet-logic'

export function useSavedWallet(userId: string | null) {
  // undefined while loading (or when the row couldn't be read), so nothing can overwrite blindly.
  const [saved, setSaved] = useState<string | null | undefined>(undefined)

  useEffect(() => {
    setSaved(undefined)
    if (!supabase || !userId) return
    let cancelled = false
    supabase
      .from('users')
      .select('wallet_address')
      .eq('id', userId)
      .maybeSingle()
      .then(({ data, error }) => {
        if (cancelled) return
        if (error) console.warn('users row', error.message)
        else setSaved(data?.wallet_address ?? null)
      })
    return () => {
      cancelled = true
    }
  }, [userId])

  const save = useCallback(
    async (address: string): Promise<SaveError | null> => {
      if (!supabase || !userId) return 'failed'
      const { error } = await supabase.from('users').update({ wallet_address: address }).eq('id', userId)
      const kind = saveErrorKind(error)
      if (kind) console.warn('save wallet', error?.message)
      else setSaved(address)
      return kind
    },
    [userId],
  )

  return { saved, save }
}
