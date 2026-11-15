import { clusterApiUrl, PublicKey } from "@solana/web3.js";

/** Devnet for the hackathon. Override with NEXT_PUBLIC_SOLANA_RPC (e.g. a Helius devnet URL). */
export const RPC_URL = process.env.NEXT_PUBLIC_SOLANA_RPC || clusterApiUrl("devnet");

const pk = (v: string | undefined) => {
  try {
    return v ? new PublicKey(v) : null;
  } catch {
    return null;
  }
};

/** CashDiff test USDC mint on devnet (docs/INTERFACES.md section 8). */
export const USDC_MINT = pk(process.env.NEXT_PUBLIC_USDC_MINT);

/** CashDiff program ID on devnet (docs/INTERFACES.md section 8). */
export const PROGRAM_ID = pk(process.env.NEXT_PUBLIC_PROGRAM_ID);

export const explorerUrl = (kind: "address" | "tx", id: string) =>
  `https://explorer.solana.com/${kind}/${id}?cluster=devnet`;
