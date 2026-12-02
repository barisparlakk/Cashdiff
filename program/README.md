# program

CashDiff's Anchor program (Anchor 0.31.1). Owner: Selim.

The contract with the agent, web app and extension is [`docs/INTERFACES.md`](../docs/INTERFACES.md) (§1, §3, §4, §5, §8). The IDL for clients is [`idl/cashdiff.json`](idl/cashdiff.json), with TypeScript types in [`idl/cashdiff.ts`](idl/cashdiff.ts). Devnet addresses are in [`devnet.json`](devnet.json).

| File | What |
|---|---|
| `programs/cashdiff/src/lib.rs` | Instructions, account validation, events |
| `programs/cashdiff/src/state.rs` | `Pool`, `LpPosition`, `Policy`, `PriceAttestation` |
| `programs/cashdiff/src/error.rs` | Error codes |
| `tests/cashdiff.ts` | Integration tests on a local validator |
| `idl/` | The built IDL and types, committed so the agent and web can use them |
| `scripts/setup-devnet.ts` | Devnet setup and config changes (test USDC mint, pool, liquidity) |
| `scripts/token-metadata.ts` | Gives the test USDC mint a name, symbol and logo in wallets |
| `scripts/docker.sh` | Runs Anchor inside Docker (no local Rust/Solana install needed) |
| `scripts/check-deps.js` | Flags dependencies that are too new for Solana's Rust 1.84 |
| `Dockerfile` | The toolchain image: Ubuntu 24.04, Rust, Solana 2.3.13, Anchor 0.31.1, Node 22 |

## Build and test

With Rust, the Solana CLI and Anchor 0.31.1 installed:

```bash
yarn install
anchor build
mkdir -p idl && cp target/idl/cashdiff.json target/types/cashdiff.ts idl/
anchor test
```

Without a local toolchain (e.g. on Windows), use Docker:

```bash
./scripts/docker.sh "yarn install && anchor build && mkdir -p idl && cp target/idl/cashdiff.json target/types/cashdiff.ts idl/ && anchor test"
```

The script mounts this folder, keeps `target/`, `node_modules`, `.anchor` (the test ledger) and caches in Docker volumes, and mounts `~/.config/solana` for the wallet. To read program logs after a test run: `./scripts/docker.sh "cat .anchor/program-logs/*"`.

**Copy the IDL into `idl/` and commit it after every program change.** It's the handoff to the agent.

### Pinned dependencies

Solana 2.3's build tools ship Cargo/Rust 1.84, but some newer crates need Rust 1.85+ (edition 2024). `Cargo.lock` pins them to older versions (`blake3 1.8.2`, `proc-macro-crate 3.2.0`, `indexmap 2.10.0`, `zeroize 1.8.1`, `zeroize_derive 1.4.2`, `unicode-segmentation 1.12.0`). Keep `Cargo.lock` committed. After changing dependencies, check with:

```bash
./scripts/docker.sh "cargo metadata --format-version 1 | node scripts/check-deps.js"
```

### Tests

The test pool uses a 2-second attestation gap and short policy windows so the 24h rule, the claim grace period and expiry can be tested without waiting. `Anchor.toml` sets `[test] upgradeable = true` so the upgrade-authority check on `initialize_pool` can be tested.

## Devnet

```bash
# Deploy or upgrade (needs about 3.5 SOL in the admin wallet the first time)
./scripts/docker.sh "anchor deploy --provider.cluster devnet"

# First run: creates the test USDC mint, initializes the pool, deposits 500 test USDC.
# Later runs: applies any config value set in the environment.
./scripts/docker.sh "anchor run setup-devnet --provider.cluster devnet"

# Examples
./scripts/docker.sh "AGENT_PUBKEY=<base58> anchor run setup-devnet --provider.cluster devnet"
./scripts/docker.sh "MIN_ATTESTATION_GAP_SECS=60 anchor run setup-devnet --provider.cluster devnet"
```

Lower `MIN_ATTESTATION_GAP_SECS` for the stage demo **before** creating the demo policy: each policy keeps the gap it was created with.

### Token name and logo

Without Metaplex metadata, wallets show the test USDC mint as "Unknown Token" with the symbol `null`. `scripts/token-metadata.ts` creates the metadata (name "CashDiff Test USDC", symbol `USDC`) and points it at `https://www.cashdiff.com/token/usdc.json`, which `web/public/token/` serves along with the logo. Deploy the web app first, so wallets can load the logo the first time they read the metadata. Then:

```bash
# Optional: simulate on devnet first (no key needed)
./scripts/docker.sh "DRY_RUN=1 anchor run token-metadata --provider.cluster devnet"

./scripts/docker.sh "anchor run token-metadata --provider.cluster devnet"
```

It signs with the admin wallet (the mint authority) and costs about 0.012 SOL (rent plus Metaplex's fee). It's safe to re-run: after a change to the name, symbol or URI in the script, it updates the metadata, and otherwise it does nothing.

## Keys

- `~/.config/solana/id.json` is the admin wallet: upgrade authority, pool admin and test USDC mint authority.
- `target/deploy/cashdiff-keypair.json` is the program keypair. It lives in the Docker volume; a backup is in `~/.config/solana/cashdiff-program-keypair.json`.
- Both are secrets and never go in the repo. Back them up.
- The agent's key is Barış's and never lives here; only its public key goes into the pool config.
