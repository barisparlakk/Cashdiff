import { useQuery } from '@tanstack/react-query'
import { readMarket } from '@/features/refunds/refunds-api'
import { supabase, SUPABASE_ANON_KEY, SUPABASE_URL } from '@/utils/supabase'
import { readObservations, readPurchase, readPurchases } from './product-api'
import { daysToCover, Observation } from './product-logic'

/** The user's purchases, re-read every 30 s while open, so a new one or a payout shows up. */
export function usePurchases(userId: string | null) {
  return useQuery({
    enabled: !!supabase && !!userId,
    queryKey: ['purchases', userId],
    queryFn: () => readPurchases(supabase!),
    refetchInterval: 30_000,
  })
}

export function usePurchase(policyId: string | undefined) {
  return useQuery({
    enabled: !!supabase && !!policyId,
    queryKey: ['purchase', policyId],
    queryFn: () => readPurchase(supabase!, policyId!),
  })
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
