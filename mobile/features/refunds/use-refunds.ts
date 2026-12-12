// The Refunds screen's three reads, as React Query queries so focus and pull-to-refresh can re-run them.
import { address } from '@solana/kit'
import { useQuery } from '@tanstack/react-query'
import { useSeekerWallet } from '@/components/seeker-wallet-provider'
import { supabase, SUPABASE_ANON_KEY, SUPABASE_URL } from '@/utils/supabase'
import { readMarket, readPayouts, USDC_MINT } from './refunds-api'
import { daysNeeded, Payout, sumTokenAmounts } from './refunds-logic'

/** Payouts are re-read every 30 s while the tab is open, so a refund shows up even without push (#107). */
export const PAYOUTS_POLL_MS = 30_000

export function usePayouts(userId: string | null) {
  return useQuery({
    enabled: !!supabase && !!userId,
    queryKey: ['payouts', userId],
    queryFn: () => readPayouts(supabase!, userId!),
    refetchInterval: PAYOUTS_POLL_MS,
  })
}

/** Enough history to price the oldest payout on the day it was paid. The function caches 365 days. */
export function useMarket(payouts: Pick<Payout, 'createdAt'>[] | undefined) {
  const days = daysNeeded(payouts ?? [], new Date())
  return useQuery({
    enabled: !!SUPABASE_URL && payouts !== undefined && payouts.length > 0,
    queryKey: ['market', days],
    queryFn: () => readMarket(days, { supabaseUrl: SUPABASE_URL, anonKey: SUPABASE_ANON_KEY }),
    staleTime: 5 * 60_000,
  })
}

/**
 * The payout wallet's test-USDC balance in micro-USDC. Read on focus and pull only: the public devnet RPC
 * rate-limits, so it isn't polled.
 */
export function useUsdcBalance(wallet: string | null | undefined) {
  const { client, chain } = useSeekerWallet()
  return useQuery({
    enabled: !!wallet && !!client,
    queryKey: ['usdc-balance', chain, wallet],
    queryFn: async () => {
      const { value } = await client.rpc
        .getTokenAccountsByOwner(address(wallet!), { mint: address(USDC_MINT) }, { encoding: 'jsonParsed' })
        .send()
      return sumTokenAmounts(value as unknown as { account: { data: unknown } }[])
    },
  })
}
