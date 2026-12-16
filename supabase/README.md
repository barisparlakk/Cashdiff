# supabase/

Database schema and Edge Functions for CashDiff. The contract is `docs/INTERFACES.md` (§5 policy creation, §6 schema).

- `migrations/`: SQL migrations, applied in filename order.
  - `20261114000000_init.sql`: core tables and RLS.
  - `20261115000000_demo_store.sql`: `demo_products`, `demo_orders` (server-only).
  - `20261117000000_policy_requests.sql`: `policy_requests`, auto-created `users` rows on sign-up, wallet format check.
  - `20261121000000_fx_rates.sql`: `fx_rates`, every TRY→USDC rate the agent read (public read; INTERFACES §11). Applied Nov 21.
  - `20261126000000_contributions.sql`: `contributions`, confirmed commissions the agent paid into the pool (service role only; INTERFACES §12). Applied Nov 26.
  - `20261209000000_watched_products.sql`: the public `watched_products` view, what CashDiff watches, for the Seeker app before sign-in (INTERFACES §15, #127). Applied Dec 9.
  - `20261209000100_purchase_unverified.sql`: adds the `purchase_unverified` reject reason for the policy worker's purchase check (INTERFACES §5, #127). Applied Dec 9, so `PURCHASE_CHECK=1` can be set.
  - `20261216000000_feedback_pilot.sql`: allows `pilot` in `feedback.kind`, for the store pilot topic on the feedback form (#161).
- `functions/create-policy/`: `POST /functions/v1/create-policy`. Checks the signed-in user and the order, then saves a `pending` policy request for the agent. Logic in `handler.ts`, Deno entry in `index.ts`.
- `functions/sign-in-code/`: `POST /functions/v1/sign-in-code`. For a signed-in user, a one-time email code for their own account (no email is sent), so the dashboard and the extension can sign each other in (INTERFACES §7). Deployed Nov 23 from the dashboard editor (single-file build of `index.ts` + `handler.ts`), JWT verification on.
- `functions/market/`: `GET /functions/v1/market?days=N`. CoinGecko's USDC price in lira, now and per UTC day, in kuruş per USDC, for the Seeker app (INTERFACES §15). The CoinGecko key stays in the function's secrets: `COINGECKO_API_KEY` (paid) or `COINGECKO_DEMO_API_KEY` (free). Without either, it calls CoinGecko's keyless public API. Cached 5 minutes. Keep JWT verification on: the app calls it with the anon key. Deployed Dec 6 with the CLI (below), JWT verification on, keyless until the hackathon key is added as a secret.
- `functions/_shared/normalize.ts`: a **copy** of `agent/src/normalize.ts` (Edge Functions can't import outside `functions/`). A test fails if they differ.

## Apply migrations

Paste each new file into the Supabase **SQL Editor** and run it, or with the CLI:

```bash
supabase link --project-ref <project-ref>
supabase db push
```

## Deploy the Edge Function

With the Supabase CLI (`brew install supabase/tap/supabase`, then `supabase login` once):

```bash
supabase functions deploy create-policy --project-ref <project-ref>
```

Without Homebrew, the npm build of the CLI works too (`npx -y supabase@latest login` once, then):

```bash
npx -y supabase@latest functions deploy market --remote=<project-ref> --use-api
```

`--use-api` bundles on Supabase's side, so Docker isn't needed.

**Or from the dashboard** (no CLI needed): Edge Functions → Deploy a new function → Via Editor. The editor takes one file, so paste a single-file build of `index.ts` + `handler.ts` + `_shared/*.ts` (imports removed, one `node:crypto` import at the top). **Set the function name field to `create-policy` before deploying:** that field becomes the URL, a random default like `rapid-worker` can't be renamed later, and the extension calls `/functions/v1/create-policy`.

Supabase provides `SUPABASE_URL`, `SUPABASE_ANON_KEY` and `SUPABASE_SERVICE_ROLE_KEY` to the function. Optional secret: `DEMO_STORE_HOSTS` (comma-separated extra demo-store hosts, e.g. `localhost` for local testing). Keep **JWT verification on** (the default).

## Test

```bash
cd agent
npm run test:functions   # create-policy against a fake Supabase, plus the normalize.ts parity check
```

## Rules

- Prices are `bigint` kuruş. USDC is `bigint` micro-USDC. Never floats.
- No names or postal addresses anywhere (KVKK). Raw order IDs aren't stored, only `order_ref_hash`.
- The agent and Edge Functions use the service-role key, which bypasses RLS. The browser and extension only ever use the anon key plus the user's own session.
