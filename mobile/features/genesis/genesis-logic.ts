// What the app shows about a wallet's Seeker Genesis Tokens. Pure, so it's tested without the RPC.

export type GenesisResult = { holds: false } | { holds: true; memberNumber: string; count: number }

/** The lowest member number stands for the wallet. A wallet can hold more than one SGT. */
export function genesisResult(tokens: { memberNumber: bigint }[]): GenesisResult {
  if (tokens.length === 0) return { holds: false }
  const lowest = tokens.reduce((a, b) => (b.memberNumber < a.memberNumber ? b : a))
  return { holds: true, memberNumber: lowest.memberNumber.toString(), count: tokens.length }
}
