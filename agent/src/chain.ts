// The agent's side of the on-chain program (docs/INTERFACES.md §3): an Anchor client built from
// the committed IDL, signed by the agent key from agent/.env. Devnet only for the hackathon.
import { readFileSync } from 'node:fs';
import anchor from '@coral-xyz/anchor';
import { Connection, Keypair, PublicKey } from '@solana/web3.js';

const { AnchorProvider, BN, Program, Wallet, utils } = anchor;
type Idl = anchor.Idl;
type AnchorProgram = anchor.Program;

const IDL_PATH = new URL('../../program/idl/cashdiff.json', import.meta.url);
export const DEFAULT_RPC = 'https://api.devnet.solana.com';

export type PoolState = {
  agent: PublicKey;
  capUsdc: bigint;
  reserves: bigint;
  outstandingExposure: bigint;
  maxExposureRatioBps: number;
};

export type PolicyState = {
  user: PublicKey;
  productHash: Buffer;
  orderRefHash: Buffer;
  purchasePrice: bigint;
  capUsdc: bigint;
  startTs: number; // unix seconds, chain time
  expiryTs: number;
};

const big = (v: { toString(): string }) => BigInt(v.toString());

/** 32 raw bytes from a 64-char hex sha256 (how Supabase stores product_hash / order_ref_hash). */
export function hexToBytes32(hex: string): number[] {
  if (!/^[0-9a-f]{64}$/.test(hex)) throw new Error(`not a 32-byte hex hash: ${hex}`);
  return [...Buffer.from(hex, 'hex')];
}

/** Base58 public key, or null if it isn't a valid one. */
export function parsePubkey(s: string): PublicKey | null {
  try {
    return new PublicKey(s);
  } catch {
    return null;
  }
}

export class Chain {
  readonly program: AnchorProgram;
  readonly agent: Keypair;
  readonly connection: Connection;

  constructor(secretKeyBase58: string, rpcUrl = DEFAULT_RPC) {
    this.agent = Keypair.fromSecretKey(utils.bytes.bs58.decode(secretKeyBase58));
    this.connection = new Connection(rpcUrl, 'confirmed');
    const provider = new AnchorProvider(this.connection, new Wallet(this.agent), { commitment: 'confirmed' });
    const idl = JSON.parse(readFileSync(IDL_PATH, 'utf8')) as Idl;
    this.program = new Program(idl, provider);
  }

  static fromEnv(env = process.env): Chain {
    if (!env.AGENT_SECRET_KEY) throw new Error('AGENT_SECRET_KEY missing in agent/.env');
    const chain = new Chain(env.AGENT_SECRET_KEY, env.SOLANA_RPC_URL || DEFAULT_RPC);
    if (env.AGENT_PUBKEY && env.AGENT_PUBKEY !== chain.agent.publicKey.toBase58()) {
      throw new Error('AGENT_SECRET_KEY does not match AGENT_PUBKEY');
    }
    return chain;
  }

  poolPda(): PublicKey {
    return PublicKey.findProgramAddressSync([Buffer.from('pool')], this.program.programId)[0];
  }

  policyPda(orderRefHashHex: string): PublicKey {
    return PublicKey.findProgramAddressSync([Buffer.from('policy'), Buffer.from(orderRefHashHex, 'hex')], this.program.programId)[0];
  }

  async pool(): Promise<PoolState> {
    const p = await (this.program.account as any).pool.fetch(this.poolPda());
    return {
      agent: p.agent,
      capUsdc: big(p.capUsdc),
      reserves: big(p.reserves),
      outstandingExposure: big(p.outstandingExposure),
      maxExposureRatioBps: Number(p.maxExposureRatioBps),
    };
  }

  /** The policy for this order, or null if none exists yet. */
  async policy(orderRefHashHex: string): Promise<PolicyState | null> {
    const p = await (this.program.account as any).policy.fetchNullable(this.policyPda(orderRefHashHex));
    if (!p) return null;
    return {
      user: p.user,
      productHash: Buffer.from(p.productHash),
      orderRefHash: Buffer.from(p.orderRefHash),
      purchasePrice: big(p.purchasePrice),
      capUsdc: big(p.capUsdc),
      startTs: Number(p.startTs),
      expiryTs: Number(p.expiryTs),
    };
  }

  /** Sends create_policy (agent signs and pays). Returns the transaction signature. */
  async createPolicy(a: { user: PublicKey; productHashHex: string; orderRefHashHex: string; purchasePrice: bigint }): Promise<string> {
    return this.program.methods
      .createPolicy(a.user, hexToBytes32(a.productHashHex), hexToBytes32(a.orderRefHashHex), new BN(a.purchasePrice.toString()))
      .accounts({ agent: this.agent.publicKey, payer: this.agent.publicKey })
      .rpc();
  }

  get agentKey(): PublicKey {
    return this.agent.publicKey;
  }

  /** The oldest transaction that touched this account (its creation), or null. */
  async firstSignature(address: PublicKey): Promise<string | null> {
    const sigs = await this.connection.getSignaturesForAddress(address, { limit: 1000 });
    return sigs.at(-1)?.signature ?? null;
  }

  async balanceSol(): Promise<number> {
    return (await this.connection.getBalance(this.agent.publicKey)) / 1e9;
  }
}

/** True if one more policy with this cap fits under the pool's exposure limit (§3). */
export function exposureAllows(pool: PoolState, cap = pool.capUsdc): boolean {
  return (pool.outstandingExposure + cap) * 10_000n <= pool.reserves * BigInt(pool.maxExposureRatioBps);
}

/** Anchor error name from a failed transaction, e.g. "ExposureLimit", or null. */
export function programErrorName(e: unknown): string | null {
  const err = e as { error?: { errorCode?: { code?: string } }; logs?: string[]; message?: string };
  if (err?.error?.errorCode?.code) return err.error.errorCode.code;
  const m = (err?.message ?? '').match(/Error Code: (\w+)/) ?? (err?.logs ?? []).join('\n').match(/Error Code: (\w+)/);
  return m?.[1] ?? null;
}
