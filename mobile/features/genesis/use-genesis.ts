// Seeker Genesis Token check (#107): does the saved payout wallet hold a Seeker Genesis Token?
// SGTs live on mainnet as Token-2022 mints in the group GT22…99Te. Solana Mobile's own
// @solana-mobile/skr-genesis-token reads the wallet's Token-2022 accounts and keeps the mints that
// belong to that group (docs.solanamobile.com, "Detecting Seeker Users").
//
// This only decides what the app shows (the badge). Anything that gives a real benefit must check
// again on the server with a Sign In With Solana proof, as Solana Mobile's docs say.
import { createSolanaRpc } from '@solana/kit'
import { getSeekerGenesisTokens } from '@solana-mobile/skr-genesis-token'
import { useQuery } from '@tanstack/react-query'
import { genesisResult, GenesisResult } from './genesis-logic'

/** Always mainnet, whatever cluster the app uses for refunds: SGTs only exist there. */
export const MAINNET_RPC = 'https://api.mainnet-beta.solana.com'
const rpc = createSolanaRpc(MAINNET_RPC)

/**
 * Null while there's no wallet. The public mainnet RPC rate-limits, so the answer is kept for an
 * hour, retried once, and a failure just means no badge.
 */
export function useGenesis(wallet: string | null | undefined) {
  return useQuery<GenesisResult>({
    enabled: !!wallet,
    queryKey: ['seeker-genesis', wallet],
    queryFn: async () => genesisResult(await getSeekerGenesisTokens(rpc, wallet as never)),
    retry: 1,
    staleTime: 60 * 60_000,
    gcTime: 60 * 60_000,
  })
}
