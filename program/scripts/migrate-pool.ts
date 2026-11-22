// One-time step after the live-rate upgrade (docs/INTERFACES.md §11), safe to re-run:
// grows a pool created before the live-rate fields to the current layout, then sets the
// rate and its limits with update_pool. Everything else in the pool stays as it is.
//
//   anchor run migrate-pool --provider.cluster devnet
//
// Env (unset = keep the pool's current value; the defaults apply only when migrating):
//   KURUS_PER_USDC       starting rate, e.g. 5074 (the agent can only move it 5% per update)
//   MAX_RATE_CHANGE_BPS  largest change per update_rate (default 500 = 5%)
//   MAX_RATE_AGE_SECS    claim refuses an older rate (default 3600)
import * as anchor from "@coral-xyz/anchor";
import { BN, Program } from "@coral-xyz/anchor";
import { PublicKey } from "@solana/web3.js";
import { Cashdiff } from "../target/types/cashdiff";

const POOL_V1_LEN = 223; // before the live-rate fields
const num = (name: string, fallback?: number) => {
  const v = process.env[name];
  if (v === undefined || v === "") return fallback;
  const n = Number(v);
  if (!Number.isInteger(n) || n <= 0) throw new Error(`${name} must be a positive integer`);
  return n;
};

async function main() {
  const provider = anchor.AnchorProvider.env();
  anchor.setProvider(provider);
  const program = anchor.workspace.Cashdiff as Program<Cashdiff>;
  const admin = (provider.wallet as anchor.Wallet).payer;
  const [pool] = PublicKey.findProgramAddressSync([Buffer.from("pool")], program.programId);

  // Unset values keep what the pool has (the defaults only apply when migrating).
  const maxRateChangeBps = num("MAX_RATE_CHANGE_BPS");
  const maxRateAgeSecs = num("MAX_RATE_AGE_SECS");
  const kurusPerUsdc = num("KURUS_PER_USDC");

  const info = await provider.connection.getAccountInfo(pool);
  if (!info) throw new Error(`No pool at ${pool.toBase58()}`);
  if (info.data.length === POOL_V1_LEN) {
    const sig = await program.methods
      .migratePool(maxRateChangeBps ?? 500, new BN(maxRateAgeSecs ?? 3600))
      .accountsPartial({ admin: admin.publicKey, pool })
      .rpc();
    console.log("Migrated the pool to the live-rate layout, tx", sig);
  } else {
    console.log(`Pool already has the current layout (${info.data.length} bytes)`);
  }

  const cur = await program.account.pool.fetch(pool);
  const sig = await program.methods
    .updatePool({
      agent: cur.agent,
      currency: cur.currency,
      kurusPerUsdc: kurusPerUsdc ? new BN(kurusPerUsdc) : cur.kurusPerUsdc,
      capUsdc: cur.capUsdc,
      policyDurationSecs: cur.policyDurationSecs,
      minAttestationGapSecs: cur.minAttestationGapSecs,
      claimGraceSecs: cur.claimGraceSecs,
      maxExposureRatioBps: cur.maxExposureRatioBps,
      maxRateChangeBps: maxRateChangeBps ?? cur.maxRateChangeBps,
      maxRateAgeSecs: maxRateAgeSecs ? new BN(maxRateAgeSecs) : cur.maxRateAgeSecs,
    })
    .accountsPartial({ admin: admin.publicKey, pool })
    .rpc();
  console.log("Set the rate and its limits with update_pool, tx", sig);

  const p = await program.account.pool.fetch(pool);
  console.log({
    kurusPerUsdc: p.kurusPerUsdc.toNumber(),
    rateUpdatedTs: new Date(p.rateUpdatedTs.toNumber() * 1000).toISOString(),
    maxRateChangeBps: p.maxRateChangeBps,
    maxRateAgeSecs: p.maxRateAgeSecs.toNumber(),
    minAttestationGapSecs: p.minAttestationGapSecs.toNumber(),
    reserves: p.reserves.toNumber() / 1e6,
    outstandingExposure: p.outstandingExposure.toNumber() / 1e6,
    policyCount: p.policyCount.toNumber(),
  });
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
