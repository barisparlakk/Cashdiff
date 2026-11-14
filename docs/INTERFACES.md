# CashDiff — Interfaces

> Shared contracts between folders. **This file wins over code**: change it here first (in a PR the other person skims), then change the code.
>
> Status: **DRAFT v0 (Sat Nov 14)**. Sections marked *Proposed* are waiting on review by the other owner.

## 1. Units

| Thing | Unit | Type | Notes |
|---|---|---|---|
| Store prices | kuruş (1 TL = 100 kuruş) | `u64` on-chain, `bigint` in Postgres | Always integers. Never floats. |
| Currency | ISO 4217 code | `text` / `[u8; 3]` | `TRY` only for the hackathon. |
| USDC amounts | micro-USDC (6 decimals, same as the mint) | `u64` / `bigint` | `5_000_000` = $5. |
| Timestamps | Unix seconds, UTC | `i64` / `timestamptz` | |
| TRY→USDC rate | kuruş per 1 USDC | `u64`, stored in Pool config | Fixed for the hackathon. Value set at deploy (about current TRY/USD, e.g. `4200` = 42.00 TL). |

Payout: `payout_usdc = min((purchase_price - attested_price) * 1_000_000 / kurus_per_usdc, cap_usdc)` (integer division, rounds down).

## 2. Product ID hash — *Proposed (Barış)*

`product_hash = sha256(utf8(normalized_url))`, giving 32 bytes. It's hex in Postgres (`products.product_hash`) and `[u8; 32]` on-chain.

`normalizeUrl(url)`:
1. Parse it. Force `https:`, lowercase the host, keep the `www.` as the store serves it.
2. Remove the fragment and **all** query parameters.
3. Remove the trailing `/` (except for the root).
4. Store-specific canonical paths:
   - Amazon: `https://www.amazon.com.tr/dp/<ASIN>` (drop the slug and the `ref` path parts).
   - Trendyol: keep the path up to and including `-p-<id>`.
5. Everything else stays as-is (path case is preserved).

The reference implementation is `agent/src/normalize.ts`, with test vectors in `agent/src/normalize.test.ts`. The program never computes the hash; it only stores and compares the 32 bytes. So there's only one implementation, and the web app and extension import or copy it.

## 3. On-chain accounts — *Selim proposes*

Selim fills in the structs. What the agent and backend need from them:

- **Pool:** `agent: Pubkey` (the attester key), `usdc_mint`, `vault`, `kurus_per_usdc: u64`, `max_exposure_ratio_bps: u16`, `reserves`, `outstanding_exposure`.
- **Policy:** `user: Pubkey` (wallet that gets paid), `product_hash: [u8; 32]`, `purchase_price: u64` (kuruş), `start_ts`, `expiry_ts` (= start + 30d), `cap_usdc: u64`, `status`. Address is a PDA, e.g. seeds `["policy", user, order_ref_hash]`, so the same order can't be insured twice.
- **PriceAttestation:** `product_hash`, `price: u64`, `observed_ts: i64`. Address is a PDA with seeds `["attestation", product_hash, observed_ts.to_le_bytes()]`.

## 4. Attestations — *Proposed (Barış), needs Selim*

**Recommendation:** the agent key is a **required `Signer`** on `submit_attestation` and `create_policy`, and the program checks `signer == pool.agent`. No ed25519 signature-verify instruction is needed, which keeps the program simple.

- `submit_attestation(product_hash, price, observed_ts)`: the agent signs and pays. Called only for **below-purchase-price observations of products with active policies** (not every observation), to keep fees and accounts small.
- `claim(policy, attestation_a, attestation_b)` is permissionless and checks:
  - Both attestations have `product_hash == policy.product_hash`.
  - `policy.start_ts < a.observed_ts < b.observed_ts <= policy.expiry_ts`.
  - `b.observed_ts - a.observed_ts >= MIN_GAP` (86_400; configurable so the demo can use e.g. 60s).
  - Both prices are `< policy.purchase_price`.
  - It pays based on the **higher** of the two prices (the conservative choice).

## 5. Policy creation — *Proposed (Barış), needs Selim*

**Recommendation:** the **agent creates the policy** (agent signs and pays the fee). `user` is a plain pubkey field, not a signer. That way the user never sees a wallet pop-up inside the extension, and the wallet only matters for receiving the payout.

Flow:
1. The extension sends `POST /functions/v1/create-policy` (a Supabase Edge Function in `supabase/`).
2. The backend fetches the product page right away (agent fetcher). It accepts the purchase only if the observed price is within ±2% of the claimed price. The policy uses the **agent's observed price**, not the user's number.
3. The backend calls `create_policy` on devnet and saves the row in `policies`.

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
Response `201`:
```json
{
  "policy_id": "uuid",
  "status": "active",
  "purchase_price": 159999,
  "cap_usdc": 5000000,
  "expires_at": "2026-12-20T14:03:00Z",
  "policy_pubkey": "base58…",
  "tx_signature": "base58…"
}
```
Errors: `400` bad input · `404` unsupported store · `409` order already protected · `422` price mismatch · `503` pool exposure limit reached.

**Note:** this means only stores the agent can read can be protected. See *Open questions*.

## 6. Supabase schema — *Proposed (Barış), Selim reviews*

The migration is in `supabase/migrations/`. Summary:

| Table | Purpose | Key columns |
|---|---|---|
| `products` | Tracked product pages | `url` (normalized, unique), `product_hash` (hex, unique), `store`, `title`, `active` |
| `price_observations` | Every successful price read | `product_id`, `price` (kuruş), `currency`, `in_stock`, `seller`, `source` (`jsonld`/`embedded`/`llm`/`demo`), `observed_at` |
| `fetch_failures` | Failed reads (for the per-store success report) | `product_id`, `stage` (`robots`/`http`/`parse`), `http_status`, `error`, `observed_at` |
| `collector_runs` | One row per cron run | `started_at`, `finished_at`, `total`, `ok`, `failed`, `by_store` (jsonb) |
| `users` | App users | `id` (= `auth.users.id`), `wallet_address` (unique). **No names or addresses.** |
| `policies` | Mirror of on-chain policies | `user_id`, `product_id`, `store`, `order_ref_hash`, `purchase_price`, `purchased_at`, `starts_at`, `expires_at`, `cap_usdc`, `status`, `policy_pubkey`, `create_tx` |
| `attestations` | Attestations the agent put on-chain | `product_id`, `observation_id`, `price`, `observed_at`, `attestation_pubkey`, `tx_signature` |
| `claims` | Payouts | `policy_id` (unique), `amount_usdc`, `attestation_a`, `attestation_b`, `tx_signature`, `status` |
| `affiliate_events` | Simulated affiliate network | `order_ref_hash`, `store`, `sale_amount`, `commission`, `status` (`sale_pending`/`confirmed`/`reversed`) |
| `waitlist` | Landing-page sign-ups (`web/`) | `email` (unique), `created_at` |

- `order_ref_hash = sha256(store + ":" + order_id)`. The raw order ID isn't stored (KVKK: minimum data). It's enough to dedupe.
- **RLS:**
  - `products` and `price_observations` are readable by everyone (price charts).
  - `policies` and `claims` are readable only by their owner.
  - `waitlist` is insert-only for anon.
  - Everything else is service-role only. The agent and Edge Functions use the service-role key.

## 7. Auth between extension and web — *Proposed (Barış), needs Selim*

- Supabase Auth with a magic link (email). Note: the email lives in `auth.users`, which is Supabase's table, not ours. Sign-in with a Solana wallet would avoid email entirely, but it takes more work; it's a stretch.
- The web app sets the session. The extension gets it through `chrome.runtime.sendMessage` from `web/` (`externally_connectable`, limited to our domain), stores it in `chrome.storage.session`, and refreshes it with the Supabase client.

## 8. Devnet USDC

One test mint for both of us, 6 decimals, mint authority = a team keypair (in `.env`, not in the repo). The mint address goes here once Selim creates it: `USDC_MINT = TBD`.

## 9. Agent key

A devnet keypair. The public key is stored in `Pool.agent` and listed here: `AGENT_PUBKEY = TBD`. The secret key lives only in `agent/.env` and GitHub Actions secrets (`AGENT_SECRET_KEY`, base58).

## Store support (probed Sat Nov 14)

| Store | Plain fetch | Price source | Collector |
|---|---|---|---|
| Vatan Bilgisayar | ✓ 200 (robots.txt `Crawl-delay: 10`) | JSON-LD `Product.offers` | v1 |
| MediaMarkt | ✓ 200 | JSON-LD, Product nested inside a `BuyAction` | v1 |
| Trendyol | ✗ 403 for the agent (Cloudflare blocks Node's HTTP client; curl got 200) | JSON-LD `Product.offers` (parser works) | Not collected. See open question 1. |
| Amazon.com.tr | ✓ 200 | HTML only, no JSON-LD | Mon (LLM fallback) |
| Hepsiburada | ✗ 403 (Akamai bot protection) | — | Extension only |
| n11 | ✗ 403 (Cloudflare) | — | Extension only |
| Teknosa | ✗ 403 (Cloudflare challenge) | — | Extension only |

We don't try to get past bot protection.

**From data-center IPs, even Vatan and MediaMarkt return 403** (GitHub Actions run, Nov 14: 0/86). So the collector runs from a Mac (`agent/README.md`, "Scheduled runs"). It also means that **server-side code on Vercel or Supabase Edge Functions can't fetch store pages.** §5's "fetch the product page right away" at policy creation has to go through the Mac agent (or use its latest observation) for real stores. The demo store is unaffected.

## Open questions

1. **Hepsiburada and Trendyol.** The agent can't read them, so it can't co-sign purchase prices or attest drops there. Options:
   - (a) Real-store protection on Vatan and MediaMarkt (plus Amazon after the LLM fallback). Hepsiburada and Trendyol run in shadow mode only (the extension records the purchase; no on-chain policy).
   - (b) Let the extension send price observations from users' own sessions. That's weaker trust and opens a fraud vector.
   - (c) An official data source (affiliate or partner product feeds). That's the right long-term answer, but not before the hackathon.

   **Recommendation: (a) for the hackathon, (c) after.** The demo store is unaffected.
2. **Trendyol seller check.** JSON-LD has no `seller`, and Trendyol is a marketplace where many sellers list the same product. The seller check has to read the page's own seller data (Mon).
3. **Fixed TRY→USDC rate value.** Pick it on deploy day.
4. Is `MIN_GAP` a Pool config value (easy demo) or a constant?
