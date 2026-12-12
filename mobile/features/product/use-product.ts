import { useQuery } from '@tanstack/react-query'
import { readMarket } from '@/features/refunds/refunds-api'
import { supabase, SUPABASE_ANON_KEY, SUPABASE_URL, useSession } from '@/utils/supabase'
import { readObservations, readPurchase, readPurchases, readWatched } from './product-api'
import { daysToCover, Observation } from './product-logic'

/** The user's purchases, re-read every 30 s while open, so a new one or a payout shows up. */
export function usePurchases(userId: string | null) {
  return useQuery({
    enabled: !!supabase && !!userId,
    queryKey: ['purchases', userId],
    queryFn: () => readPurchases(supabase!, userId!),
    refetchInterval: 30_000,
  })
}

export function usePurchase(policyId: string | undefined) {
  const session = useSession()
  const userId = session?.user.id
  const query = useQuery({
    enabled: !!supabase && !!policyId && !!userId,
    queryKey: ['purchase', userId, policyId],
    queryFn: () => readPurchase(supabase!, userId!, policyId!),
  })
  return {
    data: query.data,
    isPending: query.isPending,
    isError: query.isError,
    refetch: query.refetch,
    signedOut: session === null,
  }
}

export function useObservations(productId: string | undefined) {
  return useQuery({
    enabled: !!supabase && !!productId,
    queryKey: ['observations', productId],
    queryFn: () => readObservations(supabase!, productId!),
  })
}

/** Rate history back to the first price read. The function caches 365 days, so any length is free. */
export function useMarketFor(observations: Observation[] | undefined) {
  const days = daysToCover(observations ?? [], new Date())
  return useQuery({
    enabled: !!SUPABASE_URL && observations !== undefined && observations.length > 0,
    queryKey: ['market', days],
    queryFn: () => readMarket(days, { supabaseUrl: SUPABASE_URL, anonKey: SUPABASE_ANON_KEY }),
    staleTime: 5 * 60_000,
  })
}

/** What CashDiff watches (public, no sign-in), with 31 days of rates to price its first reads. */
export function useWatched() {
  const watched = useQuery({
    enabled: !!supabase,
    queryKey: ['watched'],
    queryFn: () => readWatched(supabase!),
    staleTime: 10 * 60_000,
  })
  const market = useQuery({
    enabled: !!SUPABASE_URL,
    queryKey: ['market', 31],
    queryFn: () => readMarket(31, { supabaseUrl: SUPABASE_URL, anonKey: SUPABASE_ANON_KEY }),
    staleTime: 5 * 60_000,
  })
  return { watched, market }
}
