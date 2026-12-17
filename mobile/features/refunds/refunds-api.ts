// Where the Refunds screen gets its numbers (docs/INTERFACES.md §6, §15):
// - the user's confirmed payouts from `claims` (RLS returns only their own, through `policies`)
// - CoinGecko's USDC/TRY rate and history from the `market` Edge Function (the key stays there)
// - the payout wallet's devnet USDC balance from the RPC
import type { SupabaseClient } from '@supabase/supabase-js'
import type { Market, Payout } from './refunds-logic'

/** The test USDC mint on devnet (program/devnet.json, §8). 6 decimals. */
export const USDC_MINT = '71bjK78Ev17vVR9v5sBKC4MGGFvLXqCRrhhNAtL7Lf6Y'

type ClaimRow = {
  policy_id: string
  amount_usdc: number | string
  tx_signature: string | null
  created_at: string
  policies: { store: string | null; products: { title: string | null } | null } | null
}

/** Confirmed payouts, newest first. Throws on a read error so the screen can say so. */
export async function readPayouts(db: SupabaseClient, userId: string): Promise<Payout[]> {
  const { data, error } = await db
    .from('claims')
    // An inner join also removes claims whose policy belongs to a different account.
    .select('policy_id, amount_usdc, tx_signature, created_at, policies!inner(store, products(title))')
    .eq('policies.user_id', userId)
    .eq('status', 'confirmed')
    .order('created_at', { ascending: false })
  if (error) throw new Error(error.message)
  return (data as unknown as ClaimRow[]).map((c) => ({
    policyId: c.policy_id,
    amountUsdc: Number(c.amount_usdc),
    createdAt: c.created_at,
    tx: c.tx_signature,
    title: c.policies?.products?.title ?? null,
    store: c.policies?.store ?? null,
  }))
}

export type MarketDeps = {
  supabaseUrl: string
  anonKey: string
  fetch?: (url: string, init?: RequestInit) => Promise<Response>
}

/** The rate now and `days` of history. Throws when the function or CoinGecko is down (502). */
export async function readMarket(days: number, deps: MarketDeps): Promise<Market> {
  const res = await (deps.fetch ?? fetch)(`${deps.supabaseUrl}/functions/v1/market?days=${days}`, {
    headers: { Authorization: `Bearer ${deps.anonKey}` },
  })
  if (!res.ok) throw new Error(`market ${res.status}`)
  const body = (await res.json()) as Market
  if (!Number.isFinite(body?.kurus_per_usdc) || !Array.isArray(body.history)) throw new Error('market shape')
  // Only the known credit link should be able to launch a browser from the market response.
  return {
    ...body,
    attribution: { text: 'Data provided by CoinGecko', url: 'https://www.coingecko.com/en/coins/usd-coin' },
  }
}

/** A devnet explorer link for a payout transaction. */
export function explorerTx(signature: string): string {
  return `https://explorer.solana.com/tx/${encodeURIComponent(signature)}?cluster=devnet`
}
