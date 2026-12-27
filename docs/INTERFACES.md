# CashDiff — Interfaces

> Shared contracts between folders. **This file wins over code**: change it here first (in a PR the other person skims), then change the code.
>
> Status: **DRAFT v1 (Sun Nov 15)**. Sections marked *Proposed* are waiting on review by the other owner.

## 1. Units

| Thing | Unit | Type | Notes |
|---|---|---|---|
| Store prices | kuruş (1 TL = 100 kuruş) | `u64` on-chain, `bigint` in Postgres | Always integers. Never floats. |
| Currency | ISO 4217 code | `text` / `[u8; 3]` | `TRY` only for the hackathon. |
| USDC amounts | micro-USDC (6 decimals, same as the mint) | `u64` / `bigint` | `5_000_000` = $5. |
| Timestamps | Unix seconds, UTC | `i64` / `timestamptz` | |
| TRY→USDC rate | kuruş per 1 USDC | `u64`, stored in Pool config | **Live** (changed Nov 21, was fixed at `4800`). The agent posts the market rate with `update_rate` (§3, §11); `claim` refuses a stale rate. e.g. `5080` = 50.80 TL. |

Payout: `payout_usdc = min((purchase_price - attested_price) * 1_000_000 / kurus_per_usdc, cap_usdc)` (integer division, rounds down), using the pool's rate **at claim time**: the user gets the TL difference converted at the day's rate.

## 2. Product ID hash — *Proposed (Barış)*

`product_hash = sha256(utf8(normalized_url))`, giving 32 bytes. It's hex in Postgres (`products.product_hash`) and `[u8; 32]` on-chain.

`normalizeUrl(url)`:
1. Parse it. Force `https:` and drop any port, lowercase the host, keep the `www.` as the store serves it. **Exception:** `localhost` and `127.0.0.1` (the demo store in development) keep their scheme and port, e.g. `http://localhost:3001/products/x`.
2. Remove the fragment and **all** query parameters.
3. Remove the trailing `/` (except for the root).
4. Store-specific canonical paths:
   - Amazon: `https://www.amazon.com.tr/dp/<ASIN>` (drop the slug and the `ref` path parts).
   - Trendyol: keep the path up to and including `-p-<id>`.
5. Everything else stays as-is (path case is preserved).

The reference implementation is `agent/src/normalize.ts`, with test vectors in `agent/src/normalize.test.ts`. The program never computes the hash; it only stores and compares the 32 bytes. So there's only one implementation, and the web app and extension import or copy it.

## 3. On-chain program — *Proposed (Selim), Barış reviews*

Program `cashdiff` (Anchor 0.31.1), source in `program/`. The IDL is the exact reference: `program/idl/cashdiff.json`, with TypeScript types in `program/idl/cashdiff.ts`. Addresses are in §8.

### Accounts (PDAs)

| Account | Seeds | Purpose |
|---|---|---|
| `Pool` | `["pool"]` | The single pool: config and accounting |
| Vault (SPL token account) | `["vault", pool]` | Holds the pool's USDC. Its authority is the `Pool` PDA |
| `LpPosition` | `["lp", pool, owner]` | One per liquidity provider |
| `Policy` | `["policy", order_ref_hash]` | One per protected purchase, so an order can't be protected twice, by any wallet |
| `PriceAttestation` | `["attestation", product_hash, observed_ts as i64 LE bytes]` | One agent-signed price observation |

`order_ref_hash` is the 32 raw bytes of `sha256(store + ":" + order_id)` (§6).

**`Pool`**

| Field | Type | Notes |
|---|---|---|
| `admin` | `Pubkey` | Can change the config |
| `agent` | `Pubkey` | The attester key (§9) |
| `usdc_mint`, `vault` | `Pubkey` | |
| `currency` | `[u8; 3]` | `TRY`. Can't change after setup |
| `kurus_per_usdc` | `u64` | Live rate (§1, §11). Set by `update_rate` (agent) or `update_pool` (admin) |
| `rate_updated_ts` | `i64` | Chain time of the last rate change (`update_rate` or `update_pool`) |
| `max_rate_change_bps` | `u16` | Largest change one `update_rate` may make. `500` = 5% |
| `max_rate_age_secs` | `i64` | `claim` fails with `RateStale` when `chain_now - rate_updated_ts` is larger. `3600` |
| `cap_usdc` | `u64` | Max payout for each new policy. Beta: `5_000_000` |
| `policy_duration_secs` | `i64` | 30 days = `2_592_000` |
| `min_attestation_gap_secs` | `i64` | The 24h rule = `86_400`. Lowered for the live demo |
| `claim_grace_secs` | `i64` | How long after expiry a policy can still be claimed before anyone may expire it |
| `max_exposure_ratio_bps` | `u16` | `outstanding_exposure <= reserves * max_exposure_ratio_bps / 10_000` |
| `total_shares` | `u64` | LP shares outstanding |
| `reserves` | `u64` | USDC the pool owns (tracked, not read from the vault) |
| `outstanding_exposure` | `u64` | Sum of `cap_usdc` over active policies |
| `total_paid`, `policy_count` | `u64` | Stats for the pool page |

**`Policy`**

| Field | Type | Notes |
|---|---|---|
| `user` | `Pubkey` | Wallet that gets paid. Not a signer |
| `product_hash`, `order_ref_hash` | `[u8; 32]` | |
| `purchase_price` | `u64` | Kuruş, **as observed by the agent** |
| `currency` | `[u8; 3]` | Copied from the pool |
| `cap_usdc` | `u64` | Copied from the pool at creation |
| `premium` | `u64` | Always 0 for now |
| `start_ts`, `expiry_ts` | `i64` | `start_ts` is the chain time at creation; `expiry_ts = start_ts + policy_duration_secs` |
| `min_attestation_gap_secs` | `i64` | Copied from the pool at creation, so lowering the pool value for a demo doesn't affect existing policies |
| `status` | enum | `Active`, `Paid`, `Expired` |
| `payout_usdc` | `u64` | 0 until paid |

**`PriceAttestation`**: `agent: Pubkey`, `product_hash: [u8; 32]`, `price: u64` (kuruş), `currency: [u8; 3]`, `observed_ts: i64`.

### Instructions

| Instruction | Signers | Args | Rules |
|---|---|---|---|
| `initialize_pool` | admin | `PoolParams` | Only the program's upgrade authority. The mint must have 6 decimals |
| `update_pool` | admin | `PoolParams` | Changes the agent key, rate, cap, windows and ratio. Existing policies keep their cap, expiry and attestation gap. Also sets `rate_updated_ts` |
| `update_rate` | **agent** | `kurus_per_usdc` | Sets the live rate and `rate_updated_ts = chain_now`. Fails with `RateChangeTooLarge` if it differs from the current rate by more than `max_rate_change_bps`, and with `InvalidRate` if it's 0. The admin can still override with `update_pool` |
| `migrate_pool` | admin | `max_rate_change_bps, max_rate_age_secs` | One-time: grows a pool created before the live rate (223 bytes) to the current layout (241 bytes), sets the two limits and `rate_updated_ts`. Fails with `AlreadyMigrated` on a current pool. Run it with `program/scripts/migrate-pool.ts` |
| `deposit` | LP | `amount` | Mints shares at the current share price. The first deposit into a pool with no shares mints 1:1 and must be at least 1 USDC (`DepositTooSmall`), so a tiny first share can't be inflated by a contribution. Fails with `PoolDepleted` while shares exist but reserves are 0 |
| `withdraw` | LP | `shares` | Fails if the remaining reserves would break the exposure limit |
| `contribute` | anyone | `amount` | Adds USDC **without** minting shares. This is where confirmed affiliate commissions go. Fails with `NoShares` while no LP holds shares, since the next depositor would otherwise get the contribution: the commission job (the agent, §12) leaves the commission pending and retries later |
| `create_policy` | **agent** (+ `payer`, normally the agent) | `user, product_hash, order_ref_hash, purchase_price` | Fails with `ExposureLimit` if `outstanding_exposure + cap_usdc` breaks the limit (the backend's `503`). A repeated order fails because the policy account already exists (the backend's `409`, see the notes) |
| `submit_attestation` | **agent** | `product_hash, price, observed_ts` | `observed_ts` must be within `[chain_now - 3600, chain_now + 60]`, so submit right after observing |
| `claim` | **agent** or the policy's `user` (`claimer`) | none | Accounts: `claimer`, `vault`, `policy`, `attestation_a` (earlier), `attestation_b` (later), `user_token`. Rules in §4. Pays `min(converted difference, cap_usdc)`; a drop too large to convert still pays the cap. Fails with `RateStale` if the rate is older than `max_rate_age_secs` |
| `expire_policy` | anyone | none | After `expiry_ts + claim_grace_secs`: status becomes `Expired` and the exposure is released |
| `close_attestation` | **agent** | none | Closes an attestation and returns its rent to the agent. Also how stale attestations are removed (§4) |

`PoolParams` = `agent, currency, kurus_per_usdc, cap_usdc, policy_duration_secs, min_attestation_gap_secs, claim_grace_secs, max_exposure_ratio_bps, max_rate_change_bps, max_rate_age_secs`.

### Notes for the agent

- `claim` pays into `user_token`, a USDC token account owned by `policy.user`. It must already exist, so put an idempotent "create associated token account" instruction before `claim` in the same transaction.
- `deposit`, `withdraw`, `contribute` and `claim` need the `vault` account passed explicitly (PDA `["vault", pool]`, also stored in `Pool.vault`). The Anchor client fills in `pool`, the policy and attestation PDAs on creation, and the token and system programs by itself.
- A duplicate order or attestation doesn't fail with a named program error: the System Program rejects the `init` ("already in use", custom error `0x0`). Check the PDA with `getAccountInfo` before sending. For orders, also check `policies.order_ref_hash` in Supabase first.
- Each attestation is a new account (about 0.0015 SOL of rent). Call `close_attestation` once no active policy needs it, and when the price recovers (§4).
- If the agent key is rotated with `update_pool`, attestations signed by the old key stop counting and can't be carried over: the PDA is already taken, and once the new key closes it only observations under 1h old can be submitted again. Set the final agent key before creating real attestations.
- Events: `PolicyCreated`, `AttestationSubmitted`, `ClaimPaid`, `PolicyExpired`, `PoolFunded` (deposit or contribute), `PoolWithdrawn`. Their fields are in the IDL.
- Error names the backend may want to map: `UnauthorizedAgent`, `UnauthorizedClaimer`, `ExposureLimit`, `BadObservedTs`, `AttestationMismatch`, `AttestationOutsideWindow`, `AttestationGapTooShort`, `NoPriceDrop`, `PolicyNotActive`, `PolicyNotExpired`, and `NoShares` for the commission job's `contribute` (§12).

## 4. Attestations — *Agreed; implemented in `program/` (Selim, Nov 15) and in the agent's drop watcher (Barış, Nov 18)*

**Recommendation:** the agent key is a **required `Signer`** on `submit_attestation` and `create_policy`, and the program checks `signer == pool.agent`. No ed25519 signature-verify instruction is needed, which keeps the program simple.

- `submit_attestation(product_hash, price, observed_ts)`: the agent signs and pays. Called only for **below-purchase-price observations of products with active policies** (not every observation), to keep fees and accounts small.
- `claim(policy, attestation_a, attestation_b)` is signed by the **agent or the policy's user** and checks:
  - Both attestations have `product_hash == policy.product_hash`.
  - `policy.start_ts < a.observed_ts < b.observed_ts <= policy.expiry_ts`.
  - `b.observed_ts - a.observed_ts >= MIN_GAP`. `MIN_GAP` is the policy's own `min_attestation_gap_secs`, copied from the pool config at creation (86_400; the admin lowers the pool value for the demo, e.g. to 60, **before** creating the demo policy).
  - Both prices are `< policy.purchase_price`.
  - It pays based on the **higher** of the two prices (the conservative choice).
  - Both attestations carry the pool's currency and were signed by the **current** `pool.agent`.
  - The policy is still `Active`. A claim stays possible after `expiry_ts` (with attestations from inside the window) until someone calls `expire_policy`, which only works after `expiry_ts + claim_grace_secs`.

**Changed from the first draft (Selim, Nov 15; Barış to confirm):** `claim` is no longer open to anyone. If it were, a third party (for example a liquidity provider) could settle a policy early on a tiny dip, using any valid pair, which closes the policy before the real drop pays out. The agent normally claims with the best valid pair; the user can also claim for themselves if the agent is down.

**Agent rule: only deterministic prices are attested (Barış, Nov 18).** An attestation and the claim it unlocks move real money, so the price behind it must come from a deterministic read: `price_observations.source` in `jsonld`, `embedded` (a store-specific selector on the page's own price block) or `demo`. Observations with `source = 'llm'` are kept as data (charts, pool analytics) but are **never** attested, never used to close a stale attestation, and never used for the §5 price check. Reason: on Nov 18 the LLM fallback returned a TL amount that really was on the page, but belonged to another variant (68.849 TL instead of 76.499 TL), and the verbatim-on-page check can't catch that.

**Fetching through Firecrawl doesn't change `source` (Barış, Nov 26).** When a store blocks the agent's own fetch, the agent may fetch the page through Firecrawl (`agent/src/firecrawl.ts`) and run the same JSON-LD and selector parsers on its raw HTML. `source` describes how the price was read, not how the page was fetched, so these reads are `jsonld` or `embedded` and can be attested. robots.txt is always obeyed: if the store blocks the agent's robots.txt request, the agent reads robots.txt through Firecrawl and applies it; a Disallow is never bypassed.

**Agent rule: close stale attestations.** The program can't see what the price did between two attestations. When an observation is at or above an active policy's purchase price, the agent must `close_attestation` the earlier below-price attestations for that product before submitting any new one. Otherwise two unrelated short dips could be paired into a claim although the price never stayed down for 24h.

**How the agent applies these rules (Barış, Nov 18, `agent/src/watch.ts`).** Every 20 s since Dec 2 (60 s before; backing off 120 s, doubling, up to 10 min while the RPC fails; on Nov 20 the public devnet RPC rate-limited a 20 s rate while a restart loop was also hitting it), for each product with an active policy: claim any policy that has a valid pair (the pair that pays most); re-read the page when due (demo store every 20 s, real stores every 2 h); close stale attestations, then ones no active policy can use; attest the read only if it's below a purchase price and starts a pair or is at least the policy's gap after the latest one; claim again. A read doesn't count if the page says out of stock or names a different seller than the latest observation at policy creation. `observed_ts` is the read time, capped at the chain's clock. The agent claims as soon as a valid pair exists; it doesn't wait for a bigger drop.

**Devnet limitation.** Neither the watcher nor `claim` waits for the store’s return window to close or for `affiliate_events.status = confirmed`. A database cancellation can stop the watcher on its next check. The program accepts the wallet as well as the agent as a signer. Attestations are per product, so delaying only the watcher cannot protect a funded pool. See the [proposed merchant release rules](RETURN_PILOT.md).

## 5. Policy creation — *Agreed (Nov 15): the Mac agent signs. Implemented: program (Selim), Edge Function and policy worker (Barış, Nov 17–18)*

**Recommendation:** the **agent creates the policy** (agent signs and pays the fee). `user` is a plain pubkey field, not a signer. That way the user never sees a wallet pop-up inside the extension, and the wallet only matters for receiving the payout.

**Who signs (decided by Barış, Nov 15):** only the agent on Barış's Mac holds the agent key and signs `create_policy`. Edge Functions can't fetch real store pages (§ Store support), so they can't check the price. The Edge Function only records a request.

Flow:
1. The extension sends `POST /functions/v1/create-policy` (a Supabase Edge Function in `supabase/`). The function checks auth, the input and the store, rejects a duplicate order, and inserts a `policy_requests` row with `status = 'pending'`. It answers `202` straight away.
2. The **policy worker** (part of `agent/`, running on the Mac) picks up pending requests within about 30s. It fetches the product page and accepts the purchase only if the observed price is within ±2% of the claimed price. The observed price must come from a deterministic read (`jsonld`, `embedded` or `demo`, see §4). If only the LLM can read the page, the request is rejected with `fetch_failed`. The policy uses the **agent's observed price**, not the user's number.
3. The worker calls `create_policy` on devnet, inserts the `policies` row, and sets the request to `accepted` (with `policy_id`), or to `rejected` with a `reason`. On-chain, `start_ts` is the chain time of this call (not `purchased_at`), and `expires_at` = `expiry_ts`.
4. The extension and web app watch the request row (Supabase Realtime, or polling) to show "Protected" or the rejection reason.

Policy worker details (`agent/src/policy.ts`, `agent/src/policy-worker.ts`; first devnet policy Nov 18):
- **Purchase check (#127, Dec 9; on with `PURCHASE_CHECK=1` in the agent's `.env`):** for the demo store, the worker accepts a request only when the latest `affiliate_events` row for its `order_ref_hash` is `sale_pending` or `confirmed`, so only a purchase made through CashDiff's link (`?aff=cashdiff`) and not returned can be protected. Otherwise it rejects with `purchase_unverified`, before reading the page or sending anything. The demo store reports a CashDiff sale at checkout. Vatan and MediaMarkt have no sales feed and stay self-declared.
- **Returns:** with the check on, the worker marks an active demo policy `cancelled` once its order's latest event is `reversed`, and the drop watcher never pays a cancelled policy. The on-chain policy stays active until it expires, because `claim` also accepts the policy's own user as signer: a program change (an agent-only void, or a verified flag on `claim`) is the real fix, after the hackathon. A return only reverses while the commission is still pending (the demo store's return window, 120 s by default).
- It polls every 15 s. Before sending, it checks the policy PDA: if a policy for this order already exists with the same wallet and product, it's one the worker created before a crash, so the request is finished as `accepted`; otherwise `already_protected`.
- It checks the exposure limit (§3) before sending, so a full pool is rejected without a fee.
- Reasons: page 404/410 → `not_a_product_page`; no deterministic price on the page → `fetch_failed`; store unreachable or RPC trouble → retried, and rejected (`fetch_failed` / `internal_error`) after 5 attempts.
- The page read is also stored as a normal `price_observations` row.

If the Mac is offline, requests stay `pending` and are processed when it's back. For the live demo the Mac is on stage, and the demo store is ours.

Request (JSON, `Authorization: Bearer <supabase access token>`):
```json
{
  "store": "trendyol",
  "product_url": "https://www.trendyol.com/apple/...-p-1198082362",
  "order_ref": "TY-123456789",
  "purchase_price": 159999,
  "currency": "TRY",
  "purchased_at": "2026-11-20T14:03:00Z"
}
```
Response `202`:
```json
{ "request_id": "uuid", "status": "pending" }
```
Synchronous errors, as `{ "error": <code>, "message": <Turkish/English text for the UI> }`:
`400 bad_input` · `401 not_signed_in` · `404 unsupported_store` · `409 already_requested` (includes `request_id` and `status` if it's the caller's own request) · `428 wallet_missing` (save `users.wallet_address` first) · `500 internal_error`.

Rules (implemented in `supabase/functions/create-policy/handler.ts`):
- **The store comes from `product_url`**, not from the client. `store` in the body is optional and must match. Policy stores are `demo` (`cashdiff-demo-store.vercel.app`, `demo.cashdiff.com`, plus the `DEMO_STORE_HOSTS` secret), `vatan` and `mediamarkt`. Everything else is `404`.
- `product_url` is normalized (§2) before it's stored and hashed. `purchase_price` is a positive integer in kuruş, and only `TRY` is accepted.
- `purchased_at` must be within the last 7 days and not in the future (5 min of clock skew allowed).
- The payout wallet is copied from `users.wallet_address` into the request, so changing the wallet later doesn't change a pending request.
- The raw order ID is never stored, only `order_ref_hash = sha256(store + ":" + order_ref)`.
- Every Supabase Auth sign-up gets a `users` row automatically (a trigger), so the wallet can be saved before the first purchase.

When the worker is done, the `policy_requests` row becomes:
```json
{
  "status": "accepted",
  "policy_id": "uuid",
  "observed_price": 159999,
  "policy_pubkey": "base58…",
  "tx_signature": "base58…"
}
```
or `"status": "rejected"` with `reason` one of `price_mismatch` · `exposure_limit` · `fetch_failed` · `not_a_product_page` · `already_protected` · `purchase_unverified` · `internal_error`. The `policies` row (§6) has the cap, start and expiry.

**Note:** this means only stores the agent can read can be protected. See *Open questions*.

## 6. Supabase schema — *Proposed (Barış), Selim reviews*

The migration is in `supabase/migrations/`. Summary:

| Table | Purpose | Key columns |
|---|---|---|
| `products` | Tracked product pages | `url` (normalized, unique), `product_hash` (hex, unique), `store`, `title`, `active` |
| `price_observations` | Every successful price read | `product_id`, `price` (kuruş), `currency`, `in_stock`, `seller`, `source` (`jsonld`/`embedded`/`llm`/`demo`; `embedded` = store-specific selector on the price block; `llm` is never attested, §4), `observed_at` |
| `fetch_failures` | Failed reads (for the per-store success report) | `product_id`, `stage` (`robots`/`http`/`parse`), `http_status`, `error`, `observed_at` |
| `collector_runs` | One row per cron run | `started_at`, `finished_at`, `total`, `ok`, `failed`, `by_store` (jsonb) |
| `users` | App users | `id` (= `auth.users.id`), `wallet_address` (unique). **No names or addresses.** |
| `policy_requests` | Purchases waiting for the agent (§5). Users read their own; only the service role writes | `user_id`, `store`, `product_url`, `product_hash`, `order_ref_hash` (unique), `claimed_price`, `purchased_at`, `wallet_address`, `status` (`pending`/`accepted`/`rejected`), `reason` (required when rejected: `price_mismatch`/`exposure_limit`/`fetch_failed`/`not_a_product_page`/`already_protected`/`purchase_unverified`/`internal_error`), `observed_price`, `policy_id`, `policy_pubkey`, `tx_signature` |
| `policies` | Mirror of on-chain policies | `user_id`, `product_id`, `store`, `order_ref_hash`, `purchase_price`, `purchased_at`, `starts_at`, `expires_at`, `cap_usdc`, `status`, `policy_pubkey`, `create_tx` |
| `attestations` | Attestations the agent put on-chain | `product_id`, `observation_id` (null if recovered after a crash), `price`, `observed_at`, `attestation_pubkey`, `tx_signature`, `closed_at` + `close_tx` (set when the agent closes it) |
| `claims` | Payouts | `policy_id` (unique), `amount_usdc`, `attestation_a`, `attestation_b`, `tx_signature`, `status` |
| `affiliate_events` | Simulated affiliate network (`demo-store/lib/affiliate.ts`) | `order_ref_hash`, `store`, `sale_amount`, `commission` (kuruş, 4%), `status` (`sale_pending`/`confirmed`/`reversed`). Append-only: one row per status change, the latest row is the current status. `confirmed` is final and is what gets contributed to the pool |
| `shadow_purchases` | Self-reported real-store purchases (§10). Users insert and read their own | `user_id`, `store` (`vatan`/`mediamarkt`/`hepsiburada`), `product_url` (the store's canonical URL), `title`, `paid_price` (kuruş, what the tester says they paid), `page_price` (kuruş on the page when recorded, may be null), `currency`, `category`, `seller`, `purchased_on` (date), `created_at`. Unique per user, product and date |
| `waitlist` | Landing-page sign-ups (`web/`) | `email` (unique), `created_at` |
| `feedback` | FAQ and store pilot forms (`web/` `/api/feedback`, `lib/feedback.ts`), pilot kind added by `20261216000000_feedback_pilot.sql` | `kind` (`idea`/`bug`/`question`/`pilot`), `message` (5–2000 characters), `email` (only if the visitor wants an answer, else null), `lang` (`tr`/`en`), `created_at` |
| `fx_rates` | Every rate the agent read (§11). Readable by everyone (rate history on the pool page) | `observed_at`, `kurus_per_usdc`, `sources` (jsonb: each source's price), `spread_bps`, `posted` (bool), `tx_signature` (when posted on-chain), `skipped_reason` |
| `contributions` | Confirmed commissions the agent paid into the pool (§12). Service role only | `order_ref_hash` (unique), `store`, `commission` (kuruş), `kurus_per_usdc` (the pool's rate when sent), `amount_usdc`, `status` (`sending`/`sent`), `tx_signature`, `created_at`, `updated_at` |

- `order_ref_hash = sha256(store + ":" + order_id)`. The raw order ID isn't stored (KVKK: minimum data). It's enough to dedupe.
- **RLS:**
  - `products` and `price_observations` are readable by everyone (price charts).
  - `policies` and `claims` are readable only by their owner.
  - `waitlist` and `feedback` are insert-only for anon. Feedback is read with the service role (Supabase dashboard).
  - Everything else is service-role only. The agent and Edge Functions use the service-role key.

## 7. Auth between extension and web — *Extension sign-in implemented (Barış, Nov 17); sign-in handoff implemented (web: Selim, Nov 22; Edge Function and extension: Barış, Nov 23)*

- Supabase Auth by **email one-time code** (its length is a Supabase setting, currently 8 digits; the extension accepts 6–10). The email lives in `auth.users` (Supabase's table, not ours). A trigger gives every new auth user a `users` row (§6).
- **Extension prototype (now):** the popup signs in on its own, so it doesn't depend on `web/`. `POST /auth/v1/otp {email, create_user: true}` sends the code; `POST /auth/v1/verify {type: "email", email, token}` returns the session. The session is stored in `chrome.storage.local` (only the extension can read it) and refreshed with `POST /auth/v1/token?grant_type=refresh_token`.
  - Requires the Supabase **"Magic Link" and "Confirm signup" email templates to include `{{ .Token }}`** (the code).
  - The built-in Supabase mailer only sends a few emails per hour. Before inviting the 15–20 testers, set up custom SMTP.
- **Wallet:** the popup saves `users.wallet_address` with the user's own session (RLS "update own wallet"). Same column the web app uses.
- **Sign-in handoff** *(implemented Nov 23)*: sign in once, on either side.
  - **Why not pass the session itself:** Supabase refresh tokens are single-use. If the dashboard and the extension shared one session, the first refresh would make the other side's refresh token stale, and reusing it later counts as a stolen token: Supabase revokes the whole session, on both sides. So each side keeps its own session, and the handoff passes a **one-time sign-in code**.
  - **Edge Function `POST /functions/v1/sign-in-code`** (Barış): needs the user's access token (`Authorization: Bearer`), checked with `/auth/v1/user`. With the service key it calls `POST /auth/v1/admin/generate_link {"type": "magiclink", "email": <the user's email>}`, which sends no email, and answers `200 {"email", "code"}` (`code` = the response's `email_otp`). `401 not_signed_in` otherwise. The code is single-use and expires like any email code.
  - **Extension** (Barış):
    - `manifest.json`: a `"key"` (public key; pins the ID to `fgcghgehofjnobgkfmnnjbjficmfgkmd` for every unpacked install) and `"externally_connectable": {"matches": ["https://cashdiff.com/*", "https://www.cashdiff.com/*"]}`. No new host permission. Localhost isn't listed, so a local program can't ask for a sign-in code; add `http://localhost:3000/*` here and in `lib/handoff.js` by hand for local work.
    - `background.js`: `chrome.runtime.onMessageExternal`, checking `sender.origin` against the same list:
      - `{"type": "cashdiff/status"}` → `{"signedIn", "email"}`
      - `{"type": "cashdiff/sign-in-code"}` → when signed in, calls `sign-in-code` with its own session → `{"email", "code"}`; else `{"error": "not_signed_in"}`
      - `{"type": "cashdiff/sign-in", "email", "code"}` → only when signed out: `verifyCode(email, code)` → `{"ok": true}`; when signed in: `{"ok": false, "error": "already_signed_in"}`
      - Any other failure answers `{"error": <the API's error code>}` (e.g. `not_signed_in`, `otp_expired`), or `"failed"` if there is none. If `sign-in-code` answers `401`, Auth no longer knows the extension's session, so the extension drops it and reports `signedIn: false`.
  - **Web** (Selim, `web/lib/extension.ts`, `web/app/[lang]/app/useExtensionHandoff.ts`): the dashboard asks the extension for its status. Dashboard signed out and extension signed in: it asks for a code and signs in with `verifyOtp`. Dashboard signed in and extension signed out: it mints a code with `sign-in-code` and sends it. Nothing happens when both are signed in, so neither side replaces the other's account. Signing out stays per side, so the dashboard remembers two things in `localStorage` (`cashdiff:handoff`): after the user presses "Sign out" on the dashboard, it doesn't pull until they sign in there again; after it has shared an account with the extension (a push or pull, or both signed in to the same email), it doesn't push that account again, so signing out of the extension sticks. Signing out ends only that side's session: the dashboard calls `signOut({ scope: "local" })` and the extension should call `POST /auth/v1/logout?scope=local`. Both default to `global`, which revokes every session of the user, so the other side would be signed out too (its access token keeps working until it expires, but `sign-in-code` answers `401` and its next refresh fails). No extension, no answer or any error: nothing happens.

## 8. Devnet addresses

`PROGRAM_ID = F4hYmbfuoiiu7JHu5Tn7E3EZyeqUbnFianqK92rRosJb`

The pool, vault, test USDC mint and current agent key are written to the committed `program/devnet.json` by `anchor run setup-devnet --provider.cluster devnet`.

One test mint for both of us, 6 decimals. Its mint authority is Selim's admin wallet (also the program's upgrade authority and pool admin), so ask Selim for test USDC. `USDC_MINT = 71bjK78Ev17vVR9v5sBKC4MGGFvLXqCRrhhNAtL7Lf6Y`

Wallets show the mint as "CashDiff Test USDC" (`USDC`) from its Metaplex metadata account `3xzzBhx1hRAyGgiJtMRfoEX7CSfTLJ7kSfeXZ3WPoYaz`, created by `program/scripts/token-metadata.ts`. Its update authority is the admin wallet. The on-chain URI is `https://www.cashdiff.com/token/usdc.json`, served with the logo from `web/public/token/`: keep those paths, or update the URI in the script and re-run it.

`POOL = 6Ax4w8VTuXi8tzZs8i613fsRYKnwTx6XM6gZtM8Pcs15` · `VAULT = 3c4ibbh5HSMAgVr1v2JHJFZui18WqMmjL6LLbvvggrpA`

Pool config on devnet (Nov 22, after the live-rate upgrade): `kurus_per_usdc` is live (5072 at the migration; the agent keeps it current), `max_rate_change_bps = 500`, `max_rate_age_secs = 86400` until the agent is posting the rate (then `3600`), `cap_usdc = 5_000_000`, 30-day policies, 60 s gap for new policies (lowered for the demo on Nov 19; older policies keep 24h), 24h claim grace, `max_exposure_ratio_bps = 5000`, about 498 test USDC of reserves.

## 9. Agent key

A devnet keypair (generated Nov 15). The public key is stored in `Pool.agent`:

`AGENT_PUBKEY = 41bWnXuUpGY6vYEhD9fq4eY1TrpdgUVpLMcDW5CZm9eS`

It was set in `Pool.agent` on devnet on Nov 15 (`program/devnet.json`). To change it, Selim runs `AGENT_PUBKEY=<key> anchor run setup-devnet --provider.cluster devnet`; do that before any real attestations (rotating the key later invalidates existing ones, §3). The agent also needs devnet SOL for fees and attestation rent. The secret key lives only in `agent/.env` on the agent's Mac (`AGENT_SECRET_KEY`, base58). It isn't in GitHub secrets, because the collector doesn't run there.

## 10. Shadow mode on real stores — *Proposed and prototyped (Barış, Nov 20)*

Goal: real unit-economics data without affiliate accounts. Testers record their real purchases; later we compare the commission we *would* have earned with the payouts we *would* have made.

- **Capture: on the product page, on an explicit click.** The extension can't detect real order confirmation pages reliably (we can't make real purchases to see them), so the tester opens the product page after buying and clicks **"Aldım, kaydet"** in the CashDiff popup. Rows are **self-reported**, and the pitch says so.
- **No passive access to stores.** The popup reads the open tab only after the click (`activeTab` + `scripting`). There are no content scripts or host permissions for real stores, and no affiliate links.
- **What's read:** JSON-LD `Product`: name, single `Offer` price in TRY, `category`, seller if named. `offers.url` must match the tab's path (client-side navigation can leave stale JSON-LD). Vatan pages often have no JSON-LD price, so the page price may be empty there; the agent reads it.
- **Stores:**

  | Store | Would-be commission | Would-be payout | Why |
  |---|---|---|---|
  | Vatan, MediaMarkt | ✓ | ✓ | The collector picks up recorded products (below), so later prices exist |
  | Hepsiburada | ✓ | ✗ | The agent can't read it (Akamai), so no later prices |
  | Trendyol | — | — | Not supported: its bot check blocks us from even verifying the page reader |

- **Storage:** `shadow_purchases` (§6), written by the extension with the user's own session. RLS: insert and read own rows only. The page price stays in this table and never goes into `price_observations` (§4 trusts only the agent's own reads there).
- **Price paid:** the tester types what they paid (prefilled with the page price). That's the baseline for both would-be numbers; the page price can differ (the purchase may be days old) or be missing (Vatan).
- **Payout side:** the collector also reads Vatan and MediaMarkt products from `shadow_purchases` of the last 30 days (newest 200), alongside `products.csv`. The URL is normalized and hashed by the agent, not the extension.
- **Commission side:** computed at analysis time from the stored category path and a rate table with a source per rate. Rates are not hard-coded.
- **Not protection:** nothing here creates a policy or pays out. The button copy says "kaydet" (record), not "koru" (protect).

## 11. Live TRY→USDC rate — *Agreed; agent (Barış, Nov 21), program and web (Selim, Nov 21)*

The rate used to be a fixed `4800` (48.00 TL). On Nov 21 the market was about 50.8, so every payout was about 6% too high. Now the agent keeps the pool's rate current, the same way it already reports prices.

**Agent (policy worker), every 10 minutes:**
1. Read USDC/TRY from **CoinGecko** (`/simple/price?ids=usd-coin&vs_currencies=try`; `COINGECKO_API_KEY` or `COINGECKO_DEMO_API_KEY` when set, the keyless API otherwise) and from public tickers with no API keys: Binance `USDCTRY`, Binance `USDTTRY`, BtcTurk `USDTTRY` (USDT ≈ USDC). *Changed Dec 13: CoinGecko is the rate, the exchanges check it.*
2. **CoinGecko read:** it is the rate if at least one exchange answered and the exchanges' median is within **2%** of it; otherwise skip this round and log it. CoinGecko alone is never enough. **No CoinGecko:** the exchanges' **median**, which needs at least 2 answers within **2%** (`(max − min) / median`).
3. Convert: `kurus_per_usdc = round(rate × 100)`.
4. Post `update_rate` when the rate moved by **≥ 0.1%** from the pool's rate, or the last update is **≥ 30 minutes** old (keeps it well inside `max_rate_age_secs`). A move larger than `max_rate_change_bps` isn't sent; it's logged for the admin.
5. Record every read in `fx_rates`, posted or not.

Until the program has `update_rate`, the agent only records the rate in `fx_rates` and logs that it can't post yet.

**Why the agent and not an oracle:** the agent is already the trusted key for prices, so this adds no new trust. The program's limits (5% per update, stale-rate check) cap the damage of a bad or stopped agent. A Pyth USD/TRY feed read inside the program is the trust-minimised next step after the hackathon (FX feeds pause on weekends, so it needs a fallback anyway).

**Web:** show the pool's `kurus_per_usdc` (and `rate_updated_ts`) instead of a fixed value; estimates use the same rate the claim will use.

## 12. Commission contributions — *Agreed on #44 (Nov 26): the agent runs it (Barış)*

Confirmed affiliate commissions go into the pool with `contribute`, so they raise the value of LP shares without minting new ones (§3). The policy worker does it every minute, right after the rate keeper, so a commission converts at a fresh rate (`agent/src/contribute.ts`).

1. Read `affiliate_events` and take the latest row per `order_ref_hash` (by `created_at`, then `id`). Only `confirmed` counts, since it's final. An order that already has a `contributions` row is skipped.
2. Convert with the pool's live rate, the same way `claim` does: `amount_usdc = floor(commission × 1_000_000 / kurus_per_usdc)`. A commission that rounds to 0 is skipped.
3. Wait, writing nothing, while the pool has no shares (`NoShares`) or the agent's USDC account is missing or holds less than the amount. These cases are logged once per round.
4. Insert the `contributions` row with `status = 'sending'` **before** sending. The unique `order_ref_hash` makes that row the lock, so a crash or a second worker can't pay the same order twice.
5. Send `contribute` from the agent's USDC account (`contributor` = the agent key), then set `status = 'sent'` and `tx_signature`.
   - If the transaction was rejected (a program error or failed preflight), nothing was paid. The row is deleted and the order is tried again next round.
   - If the outcome is unknown (timeout, dropped connection), the row stays `sending` and is logged every round, but it's never retried automatically. Check the agent's USDC account on the explorer, then set the row to `sent` with the signature, or delete it so it's retried.

**Funding:** the money comes from the agent's own USDC associated token account for `USDC_MINT` (§8). The agent creates it on its first round. The admin (Selim, the mint authority) sends test USDC to it. In production this is where the affiliate network's payouts would land after conversion to USDC.

## 13. Pollar wallet for payouts — *Proposed (Barış, Nov 26); web by Selim (#56)*

A payout wallet for shoppers who don't have a Solana wallet: they sign in with Google or email through Pollar (`@pollar/react`) and Pollar creates a Solana wallet for them.

- **Nothing changes outside `web/`.** The agent creates and claims policies (§5), and `user` is a plain pubkey, so the Pollar wallet only receives USDC. Its address goes into `users.wallet_address` with the same call as any other wallet, and the extension, the policy worker and the program see an ordinary address.
- **The address** is the entry in `usePollar().wallets` with `chain === "SOLANA"` (`wallet` alone is the Stellar one).
- **wallet-adapter stays.** Pollar can't sign Anchor transactions, so LP `deposit`/`withdraw` and a user's own `claim` keep using Phantom/Solflare. Pollar sits next to it as a second way to set the payout wallet.
- **Key:** a publishable `pub_testnet_…` key (test mode = Solana devnet), `NEXT_PUBLIC_POLLAR_API_KEY` in Vercel and `web/.env.local`. Publishable keys are meant for the browser, but keep it out of issues and the repo: the repo goes public.
- **Pollar app (set up Nov 26, test mode):** Wallets feature on, Solana the only chain, wallet created at login, Pollar custody. Allowed origins and OAuth redirect URIs (exact hosts, no wildcards): `https://www.cashdiff.com`, `https://cashdiff.com`, `https://cashdiff.vercel.app`, `http://localhost:3000`, with `/app` as the redirect path. A new Vercel host must be added there before Pollar login works on it.
- **USDC:** our test mint `71bjK78E…7Lf6Y` is enabled as a custom Solana token (decimals read from chain: 6), with transfer sponsorship on, so `sendPayment` needs no SOL. The app is on Pollar credits (1,000 free = $10): Pollar pays fees from its own wallets, so there's no GAS wallet to fund. New wallets get 0 SOL: receiving a refund needs none, because the agent's `claim` creates the token account.
- **Cash-out:** Pollar lists no TRY ramp, and no Solana ramp works on devnet. The UI shows it as "coming", never as live.

## 14. Ask CashDiff voice agent — *Proposed (Barış, Nov 28; list of purchases Nov 29); web by Barış, Selim skims*

A voice answer to "why haven't I been paid yet?" on the dashboard, through an ElevenLabs agent. Plan: `docs/ASK_CASHDIFF.md`.

- **Nothing changes outside `web/`.** No schema, agent or program change. The answer comes from the `Item` the dashboard already loaded (`web/lib/items.ts`), under the shopper's own RLS.
- **One call button.** A single floating button on the dashboard starts the call. The call is about all of the signed-in shopper's purchases, not one row.
- **Read-only.** The agent has one client tool, `get_protection_status`, with no arguments. It can't create, claim, change or sign anything.
- **Tool output** is the shopper's purchases, newest first (by purchase date), at most the 20 most recent, plus the current local time:

  ```json
  { "purchases": [{ "product": "…", "boughtOn": "27 Kas", "state": "…", "paidTry": "…", "lowestTry": "…",
                    "drop": { … } | null, "payout": { … } | null, "expiresAt": "…" | null }],
    "now": "29 Kas 14:05" }
  ```

  Each entry holds only: product title, purchase date (`boughtOn`, so two purchases with the same name can be told apart), state (`pending | rejected | no_drop | confirming | paid | expired | cancelled`), purchase and lowest price, the drop (price, seen at, earliest payout, second check due), the payout (USDC, paid at), expiry. Each entry is built field by field. Never the URL, order ref, wallet address, tx signature, policy address, email or token.
- **Data source.** Only the purchases the dashboard already loaded, read at the moment of the tool call. No new query and no new route.
- **Session route** `POST /api/voice/session`: needs the Supabase access token, checks it with `auth.getUser`, returns an ElevenLabs conversation token. `ELEVENLABS_API_KEY` and `ELEVENLABS_AGENT_ID` are server-only Vercel env vars. Without them the route answers 503 and the dashboard hides the call button.
- **Limits** are set on the agent, not in `web/`: max duration 120 s, a daily call limit, a credit limit on the key, shortest retention.

## 15. Seeker app (`mobile/`) — *Proposed (Barış, Dec 6); app by Selim and Barış, #107*

A native Android app for the Long Tail **Seeker Mobile Apps with CoinGecko Data** track. Plan and dates: #107. Nothing changes in `program/`.

**Who owns what in `mobile/`.**
- Selim: the app shell, the wallet, Refunds, Product and the Genesis Token check.
- Barış: the share-to-track screen (`app/track.tsx`, `features/track/`) and push registration (`features/push/`).
- Each person touches only their own files. A shared file (`copy.ts`, `app/_layout.tsx`) is changed in a small PR the other person skims.

**What ships in the APK.**
- `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY`, which are public anyway. Nothing else.
- The CoinGecko key lives only in the `market` Edge Function's secrets (below).

**Sign-in: the wallet is the account (#127, Dec 9).**
- **New accounts sign in with the wallet only.** No email, so the app keeps only what KVKK allows: the wallet address.
  1. MWA connect and Sign In With Solana in one wallet launch. The app checks the answer: the address is the signing key, the signed text carries this sign-in's nonce, and the Ed25519 signature is valid.
  2. `supabase.auth.signInWithWeb3({ chain: 'solana', message, signature })` with the exact text the wallet signed. Supabase checks it again and creates or finds the account, keyed on the address. The new-user trigger creates the `users` row as for any sign-up.
  3. The app saves the same address as `users.wallet_address` with the new session (RLS "update own wallet", §6). If that fails (`23505`: the wallet is already on another account), the app signs out again, so there's never a wallet account without a payout wallet.
- **What Supabase requires** (auth server, `grant_type=web3`):
  - the Web3 (Solana) provider on (Dashboard → Authentication → Sign In / Providers)
  - the message's URI (`https://www.cashdiff.com`, `AppConfig.identity`) on the Site URL or Redirect URLs, with and without a trailing slash
  - the domain equal to the URI's host, a Chain ID of `solana:devnet` (or another `solana:` network), and Issued At within the last 10 minutes
- **Sessions from before Dec 9** that signed in with an email code keep working: Settings shows the email and links a payout wallet the old way.
- **Limits, for after the hackathon:** the web and the extension still sign in with email. `sign-in-code` (§7) returns 401 for a wallet account, so the web↔extension handoff doesn't work for it. A wallet already saved on an email account can't sign in as a new wallet account (`23505`).
- The signature proves ownership to Supabase, but `users.wallet_address` still trusts the session, as for the web and the extension.

### What CashDiff watches: `watched_products` (public view, Barış)

Shown on the Purchases tab before sign-in, and while a signed-in user has no purchases yet.
- **One row per real-store product** (`vatan`, `mediamarkt`, `amazon`; demo products are left out because their price is the admin slider's): `id, store, title, url, first_at, first_price, last_at, last_price`. The first read is the oldest in the last 30 days and the last is the newest; prices are kuruş.
- **Only products still being read** (a read in the last 3 days) **with reads on at least two days.** LLM reads are left out (§4).
- `security_invoker`, so it adds no access: products and price reads are public already (§6). Read with the anon key.
- **The app** converts both prices to micro-USDC with that day's rate from `market` (same formula as below) and shows the change in lira and in dollars, biggest lira rise first, with "Data provided by CoinGecko".

### Market data: `GET /functions/v1/market` (Barış)

CoinGecko's USDC price in lira, now and per day, in our units (§1).
- **Request:** `?days=N`, where N is 1–365 (default 30).
- **Auth:** the anon key is enough (`Authorization: Bearer <anon key>`, JWT verification on). A signed-in user's token works too.

Response `200`:
```json
{
  "kurus_per_usdc": 5095,
  "at": "2026-12-06T13:00:00.000Z",
  "history": [{ "day": "2026-11-06", "kurus_per_usdc": 5032 }, …],
  "attribution": { "text": "Data provided by CoinGecko", "url": "https://www.coingecko.com/en/coins/usd-coin" }
}
```

- **`kurus_per_usdc`:** an integer, the same unit as the pool's rate (§1, §11). It's TL per USDC × 100, rounded.
- **`at`:** CoinGecko's own update time.
- **`history`:** one value per UTC day, oldest first, the last price CoinGecko has for that day. Today is included.
- **`attribution`:** the app shows `attribution.text` linked to `attribution.url` on every screen that uses these numbers (CoinGecko's attribution guide).
- **Errors:** `{ "error", "message" }`. They are `400 bad_input` (days out of range), `405 method_not_allowed`, and `502 upstream_failed` (CoinGecko is down or rate-limited, and there's nothing in the cache).
- **Cache:** the function always fetches the full 365 days and slices it for each `days` value, so one cached answer (5 minutes) serves every request and cycling `days` costs no extra CoinGecko calls. Plus `Cache-Control: public, max-age=300`.
- **Keys and fallbacks:**
  - With `COINGECKO_API_KEY` (the hackathon's Analyst key, a function secret): `pro-api.coingecko.com` with `x-cg-pro-api-key`.
  - With `COINGECKO_DEMO_API_KEY`: `api.coingecko.com` with `x-cg-demo-api-key`.
  - With neither: keyless `api.coingecko.com`. The Analyst key ends Dec 31, so the fallback matters.
- **CoinGecko calls:**
  - `/simple/price?ids=usd-coin&vs_currencies=try&include_last_updated_at=true` for the current rate.
  - `/coins/usd-coin/market_chart?vs_currency=try&days=365&interval=daily` for the history.

### What the app computes with it (Selim)

**Product in TRY and USD ("the price didn't drop, the lira did").**
- **Data:** read the product's `price_observations` (public, §6) for `product_id`, ordered by `observed_at`. Take `product_id` from the user's own `policies` row.
- **Formula:** each price in micro-USDC = `price × 1_000_000 / kurus_per_usdc`, using that UTC day's rate. If a day has no rate, use the nearest earlier day. This is the same integer formula as the payout (§1).

**What a refund is really worth.**
- **Data:** the user's own `claims` (`status = 'confirmed'`).
- **Paid then:** `amount_usdc × rate(created_at day) / 1_000_000` kuruş.
- **Worth now:** `amount_usdc × kurus_per_usdc / 1_000_000` kuruş.
- **Shown:** both numbers, plus the difference. Kept in lira, the refund would still be the "then" amount.

### Share to track (Barış)

1. **Entry:** an Android `SEND` intent with `text/plain` (the store app's Share menu), or the deep link `cashdiff://track?url=<encoded product URL>`. The deep link may add `&order=<order no>&price=<kuruş>`: the demo store's order page links back this way for orders that came through CashDiff ("CashDiff uygulamasında koru"), so nothing is typed. The Purchases tab's "Demo mağazadan al" opens `https://demo.cashdiff.com/?aff=cashdiff` (#127).
2. **URL:** the app takes the first `https://` URL in the shared text. If the store isn't a policy store (§5: `demo`, `vatan`, `mediamarkt`), it says so and stops; Trendyol and Hepsiburada links get "not supported yet".
3. **Form:** the user confirms the price they paid (TL) and the order number. The app sends `create-policy` (§5, unchanged), so `purchased_at` is now unless the user changes it.
4. **Status:** the app watches its `policy_requests` row until it's `accepted` or `rejected`, and shows the reason.
- The order number is sent once and never stored on the device (KVKK: only `order_ref_hash` is kept, by the function).
- **Tracking started (#127):** when the request is `accepted`, the app shows one local notification, "Takip başladı: <product>, 30 gün…". The product name comes with the request row (`policies(products(title))`). Local, so it needs no FCM. Never sent for a rejected request. The app asks for notification permission here if sign-in didn't.

### Push on payout (Barış)

- **Table `push_tokens`:**
  - Columns: `id`, `user_id` (default `auth.uid()`), `expo_token` (unique), `created_at`, `updated_at`.
  - RLS: a user reads and deletes only their own rows. The agent reads with the service role.
  - **Insert goes through `register_push_token(token text)`,** a `security definer` function. It upserts on `expo_token` and sets `user_id = auth.uid()`. A phone that signs in with another account (one emulator, two testers) moves its token to the new account. A plain insert would hit the unique constraint on the old account's row, which RLS hides.
- **Registration:** the app registers after sign-in. On sign-out it deletes its token *before* `signOut()`, because RLS needs the session (`signOutAndForgetPush()` in `features/push/`).
- **In the app:** a push shows while the app is open too. A tap on `data.type === 'refund'` opens the Refunds tab.
- **Sending:** when the agent sees a claim go `confirmed`, it sends one Expo push (`https://exp.host/--/api/v2/push/send`) to each of the policy owner's tokens:
  - title "Fiyat düştü" / "Price dropped"
  - body "₺X fark, Y USDC cüzdanında" / "₺X back, Y USDC in your wallet"
  - `data: { "type": "refund", "policy_id" }`
- **Failures:** a failed push is logged and never retried in a loop. A `DeviceNotRegistered` answer deletes that token.
- **Release builds:** Android pushes need FCM credentials in EAS. Without them, the Refunds screen still shows the payout on its next refresh.

## Store support (probed Sat Nov 14)

| Store | Plain fetch | Price source | Collector |
|---|---|---|---|
| Vatan Bilgisayar | ✓ 200 (robots.txt `Crawl-delay: 10`) | JSON-LD `Product.offers`; some pages have none (only `hasVariant`), then the `product-detail-price-big` block (`embedded`) | v1 |
| MediaMarkt | ✓ 200 | JSON-LD, Product nested inside a `BuyAction` | v1 |
| Trendyol | ✗ 403 for the agent (Cloudflare blocks Node's HTTP client; curl got 200) | JSON-LD `Product.offers` (parser works) | Not collected. See open question 1. |
| Amazon.com.tr | ✓ 200 | HTML only, no JSON-LD: the price-to-pay span in `#corePrice_feature_div` (`embedded`), LLM as last resort | Data only (not a policy store) |
| Hepsiburada | ✗ 403 (Akamai bot protection) | — (in a normal browser: JSON-LD `Product` with price and category) | Extension shadow mode only (§10) |
| Demo store (ours) | ✓ `https://cashdiff-demo-store.vercel.app` | JSON-LD `Product.offers`; order pages have JSON-LD `Order` + `data-cashdiff-*` | Agent (`DEMO_STORE_HOST`) and extension |
| n11 | ✗ 403 (Cloudflare) | — | Extension only |
| Teknosa | ✗ 403 (Cloudflare challenge) | — | Extension only |

We don't try to get past bot protection.

**From data-center IPs, even Vatan and MediaMarkt return 403** (GitHub Actions run, Nov 14: 0/86). So the collector runs from a Mac (`agent/README.md`, "Scheduled runs"). It also means that **server-side code on Vercel or Supabase Edge Functions can't fetch store pages.** §5's "fetch the product page right away" at policy creation has to go through the Mac agent (or use its latest observation) for real stores. The demo store is unaffected.

## Open questions

1. **Hepsiburada and Trendyol.** The agent can't read them, so it can't co-sign purchase prices or attest drops there. Options:
   - (a) Real-store protection on Vatan and MediaMarkt (plus Amazon after the LLM fallback). Hepsiburada and Trendyol run in shadow mode only (the extension records the purchase; no on-chain policy).
   - (b) Let the extension send price observations from users' own sessions. That's weaker trust and opens a fraud vector.
   - (c) An official data source (affiliate or partner product feeds). That's the right long-term answer, but not before the hackathon.

   **Recommendation: (a) for the hackathon, (c) after.** The demo store is unaffected. Shadow mode as built (§10): Vatan, MediaMarkt and Hepsiburada; Trendyol dropped.
2. **Trendyol seller check.** JSON-LD has no `seller`, and Trendyol is a marketplace where many sellers list the same product. The seller check has to read the page's own seller data (Mon).
3. ~~**Fixed TRY→USDC rate value.** Pick it on deploy day.~~ **Changed (Nov 21):** the rate is live, posted by the agent (§11).
4. ~~Is `MIN_GAP` a Pool config value (easy demo) or a constant?~~ **Resolved:** it's the pool config value `min_attestation_gap_secs`, copied into each policy at creation (§3).
5. ~~Who signs `create_policy` in the backend?~~ **Resolved (Barış, Nov 15):** the Mac agent. The Edge Function writes a `policy_requests` row, and the agent's policy worker verifies the price and signs (§5).
