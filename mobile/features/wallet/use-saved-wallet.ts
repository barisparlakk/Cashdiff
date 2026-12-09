// The payout wallet saved on the user's row (users.wallet_address, docs/INTERFACES.md §6, §15).
// Read and written with the user's own session; RLS "update own wallet" allows only their row.
// The web dashboard and the extension write the same column.
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useCallback } from 'react'
import { supabase } from '@/utils/supabase'
import { SaveError, saveErrorKind } from './wallet-logic'

const key = (userId: string | null) => ['saved-wallet', userId]

export function useSavedWallet(userId: string | null) {
  const queryClient = useQueryClient()
  const query = useQuery({
    enabled: !!supabase && !!userId,
    queryKey: key(userId),
    queryFn: async () => {
      const { data, error } = await supabase!.from('users').select('wallet_address').eq('id', userId!).maybeSingle()
      if (error) throw new Error(error.message)
      return (data?.wallet_address as string | null | undefined) ?? null
    },
  })
  // undefined while loading (or when the row couldn't be read), so nothing can overwrite blindly.
  const saved: string | null | undefined = userId ? query.data : undefined

  /**
   * Saves the wallet on the user's row. `forUser` is for the moment right after sign-in, when the
   * session already exists but this hook hasn't re-rendered with the new user id yet.
   */
  const save = useCallback(
    async (address: string, forUser: string | null = userId): Promise<SaveError | null> => {
      if (!supabase || !forUser) return 'failed'
      // .select() makes an update that matched no row (RLS, a missing row) show up as a failure.
      const { data, error } = await supabase
        .from('users')
        .update({ wallet_address: address })
        .eq('id', forUser)
        .select('id')
      const kind = saveErrorKind(error) ?? (data?.length ? null : 'failed')
      if (kind) console.warn('save wallet', error?.message ?? 'no row updated')
      else await queryClient.invalidateQueries({ queryKey: key(forUser) })
      return kind
    },
    [queryClient, userId],
  )

  return { saved, save }
}
