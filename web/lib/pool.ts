// Reads the pool and its policies straight from devnet, no wallet needed. The pool page calls
// it on the server; the dashboard decodes its own policies in the browser.
// Byte layouts mirror program/programs/cashdiff/src/state.rs (8-byte Anchor discriminator
// first, then the fields in order, little-endian). If state.rs changes, update this file.
import { Connection, PublicKey } from "@solana/web3.js";
import { PROGRAM_ID, RPC_URL } from "./solana";

const POOL_DISC = [241, 154, 109, 4, 17, 177, 109, 188];
const POLICY_DISC = [222, 135, 7, 163, 235, 177, 33, 68];
const POOL_SIZE = 223; // before the live rate; the upgraded pool is POOL_V2_SIZE
const POOL_V2_SIZE = 241; // 8 + Pool::INIT_SPACE
const POLICY_SIZE = 165; // 8 + Policy::INIT_SPACE

export type PoolState = {
  address: string;
  admin: string;
  agent: string;
  usdcMint: string;
  vault: string;
  currency: string;
  kurusPerUsdc: number;
  capUsdc: number; // micro-USDC
  policyDurationSecs: number;
  minAttestationGapSecs: number;
  claimGraceSecs: number;
  maxExposureRatioBps: number;
  reserves: number; // micro-USDC
  outstandingExposure: number; // micro-USDC
  totalPaid: number; // micro-USDC
  policyCount: number;
  // Live rate (docs/INTERFACES.md §11); null on a pool from before the upgrade.
  rateUpdatedTs: number | null; // unix seconds
  maxRateChangeBps: number | null;
  maxRateAgeSecs: number | null;
};

export type PolicySummary = {
  address: string;
  purchasePrice: number; // kuruş
  capUsdc: number;
  startTs: number; // unix seconds
  expiryTs: number;
  gapSecs: number; // the "drop has to last" rule, copied from the pool at creation
  status: "active" | "paid" | "expired";
  payoutUsdc: number;
};

const STATUS = ["active", "paid", "expired"] as const;

const matches = (data: Buffer, disc: number[]) => disc.every((b, i) => data[i] === b);
// u64/i64 values here (micro-USDC, seconds) stay far below 2^53, so Number is exact.
const u64 = (d: Buffer, o: number) => Number(d.readBigUInt64LE(o));
const i64 = (d: Buffer, o: number) => Number(d.readBigInt64LE(o));
const key = (d: Buffer, o: number) => new PublicKey(d.subarray(o, o + 32)).toBase58();

function decodePool(address: PublicKey, d: Buffer): PoolState {
  if (d.length < POOL_SIZE || !matches(d, POOL_DISC)) throw new Error("Not a pool account");
  return {
    address: address.toBase58(),
    admin: key(d, 8),
    agent: key(d, 40),
    usdcMint: key(d, 72),
    vault: key(d, 104),
    currency: d.subarray(136, 139).toString("ascii"),
    kurusPerUsdc: u64(d, 139),
    capUsdc: u64(d, 147),
    policyDurationSecs: i64(d, 155),
    minAttestationGapSecs: i64(d, 163),
    claimGraceSecs: i64(d, 171),
    maxExposureRatioBps: d.readUInt16LE(179),
    // total_shares at 181
    reserves: u64(d, 189),
    outstandingExposure: u64(d, 197),
    totalPaid: u64(d, 205),
    policyCount: u64(d, 213),
    // bump 221, vault_bump 222; the live-rate fields follow (pool v2, 241 bytes).
    rateUpdatedTs: d.length >= POOL_V2_SIZE ? i64(d, 223) : null,
    maxRateChangeBps: d.length >= POOL_V2_SIZE ? d.readUInt16LE(231) : null,
    maxRateAgeSecs: d.length >= POOL_V2_SIZE ? i64(d, 233) : null,
  };
}

/** The pool's current TRY→USDC rate, read in the browser. Null if it can't be read. */
export async function loadRate(): Promise<number | null> {
  if (!PROGRAM_ID) return null;
  try {
    const [poolKey] = PublicKey.findProgramAddressSync([Buffer.from("pool")], PROGRAM_ID);
    const info = await new Connection(RPC_URL, "confirmed").getAccountInfo(poolKey);
    return info ? decodePool(poolKey, info.data).kurusPerUsdc : null;
  } catch (e) {
    console.warn("pool rate", e);
    return null;
  }
}

/** A policy account, or null if the bytes aren't one. The dashboard uses it too (lib/items.ts). */
export function decodePolicy(address: PublicKey, d: Buffer): PolicySummary | null {
  if (d.length < POLICY_SIZE || !matches(d, POLICY_DISC)) return null;
  return {
    address: address.toBase58(),
    // user 8, product_hash 40, order_ref_hash 72
    purchasePrice: u64(d, 104),
    // currency 112
    capUsdc: u64(d, 115),
    // premium 123
    startTs: i64(d, 131),
    expiryTs: i64(d, 139),
    gapSecs: i64(d, 147),
    status: STATUS[d[155]] ?? "expired",
    payoutUsdc: u64(d, 156),
  };
}

export async function loadPool(): Promise<{ pool: PoolState; policies: PolicySummary[] }> {
  if (!PROGRAM_ID) throw new Error("NEXT_PUBLIC_PROGRAM_ID is not set");
  const conn = new Connection(RPC_URL, "confirmed");
  const [poolKey] = PublicKey.findProgramAddressSync([Buffer.from("pool")], PROGRAM_ID);

  const [poolInfo, policyAccounts] = await Promise.all([
    conn.getAccountInfo(poolKey),
    conn.getProgramAccounts(PROGRAM_ID, { filters: [{ dataSize: POLICY_SIZE }] }),
  ]);
  if (!poolInfo) throw new Error("The pool account doesn't exist on this cluster");

  const policies = policyAccounts
    .map((a) => decodePolicy(a.pubkey, a.account.data))
    .filter((p): p is PolicySummary => p !== null)
    .sort((a, b) => b.startTs - a.startTs);

  return { pool: decodePool(poolKey, poolInfo.data), policies };
}
