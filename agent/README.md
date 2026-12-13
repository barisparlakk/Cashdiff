# agent/

The price agent: the **collector** reads `products.csv`, fetches each product page politely, reads the price (schema.org JSON-LD, then a store-specific selector, then an LLM as last resort), and stores it in Supabase. The **policy worker** turns pending policy requests into on-chain policies, its **drop watcher** attests price drops and claims payouts, and its **rate keeper** keeps the pool's TRY→USDC rate current.

Contracts (units, product hash, schema) are in `docs/INTERFACES.md`.

## Run

```bash
cd agent
npm install
npm test                 # unit tests (normalize, price parsing, JSON-LD on real fixtures)
npm run collect:dry      # no Supabase needed: writes data/observations.jsonl
npm run collect:local    # writes to Supabase using agent/.env (copy .env.example)
npm run collect          # same, but reads env vars from the environment (used by CI)
npm run collect -- --limit 5
```

## Policy worker

Turns pending `policy_requests` (written by the `create-policy` Edge Function) into on-chain policies. It runs on the Mac because it holds the agent key and stores block data-center IPs (`docs/INTERFACES.md` §5).

```bash
npm run policy-worker -- --once   # process what's pending now, then exit
npm run policy-worker             # keep polling every 15 s
```

For each request, it:
1. Checks the request row (wallet, product hash, store).
2. Looks for an existing policy PDA for the order. If it's ours from a crashed run, it finishes the request; if not, the request is `already_protected`.
3. Reads the page with JSON-LD or the store selector (never the LLM), and requires the price to be within ±2% of the claim.
4. Checks the pool's exposure limit.
5. Calls `create_policy` with the **observed** price, then writes the `policies` row and sets the request to `accepted` or `rejected`.

Store or RPC trouble is retried up to 5 times before the request is rejected. Needs `AGENT_SECRET_KEY` (and optionally `SOLANA_RPC_URL`) in `agent/.env`.

### Drop watcher

The same process runs the drop watcher every 20 s, backing off (120 s, doubling, up to 10 min) while the Solana RPC fails (`src/watch.ts`, rules in `src/drops.ts`, `docs/INTERFACES.md` §4). For every product with an active policy on-chain it:
1. **Claims** any policy that already has a valid pair of attestations (the pair that pays most).
2. **Re-reads the page** when due: the demo store every 20 s, real stores every 2 hours. JSON-LD or the store selector only, never the LLM. Each read is stored in `price_observations`.
3. **Closes stale attestations:** if the price is back at or above a purchase price, attestations that were below it are closed first, so two separate dips can't be paired. Attestations no active policy can use are closed too (rent goes back to the agent).
4. **Attests** the read only when it's below a policy's purchase price and starts a pair or completes one (at least the policy's gap after the latest attestation), so a drop costs two attestations, not one per read. An out-of-stock page or a different seller than at purchase doesn't count.
5. **Claims again** if the new attestation completed a pair, creating the user's USDC account in the same transaction.

It also calls `expire_policy` on policies past expiry plus the grace period, and mirrors status changes to `policies`, `attestations` (`closed_at`, `close_tx`) and `claims`. The chain is the source of truth: after a crash the next tick picks up from the accounts on-chain.

### Commission contributions

Every minute the same process pays confirmed affiliate commissions into the pool with `contribute` (`src/contribute.ts`, `docs/INTERFACES.md` §12). It takes each order whose latest `affiliate_events` row is `confirmed` and has no `contributions` row yet. It converts the kuruş commission at the pool's live rate, rounding down like `claim`, and pays it from the agent's own USDC account.

- It waits, writing nothing, while the pool has no LP shares or the agent's USDC account holds too little. It creates that account on its first round and logs the address to fund.
- It inserts the `contributions` row as `sending` before sending, so the same order can't be paid twice. A rejected transaction releases the row for the next round. An unknown outcome (a timeout) keeps it as `sending` and is logged every round; check the explorer, then set it to `sent` or delete it.

## Scheduled runs (Mac LaunchAgent)

Vatan and MediaMarkt return 403 to GitHub Actions (data-center IPs), so the 8h schedule runs on a Mac instead. It uses a dedicated clone outside Desktop/Documents, because iCloud stalls `node_modules` and macOS blocks background jobs from reading those folders.

```bash
git clone https://github.com/barisparlakk/Cashdiff.git ~/cashdiff-collector
cp <your checkout>/agent/.env ~/cashdiff-collector/agent/.env
~/cashdiff-collector/agent/scripts/install-launchagent.sh
```

This installs two LaunchAgents: the collector (below) and the **policy worker**, which is always running (`KeepAlive`; idle it uses about 0.2% CPU and 150 MB, and it doesn't keep the Mac awake). The worker exits every hour; launchd restarts it after a `git pull`, so merged changes reach it within an hour. Worker log: `~/Library/Logs/cashdiff-policy-worker.log`.

- It runs at 00:17, 08:17 and 16:17. If the Mac is asleep, launchd runs it once on wake.
- Each run does `git pull --ff-only` first, so changes merged to `main` (for example `products.csv`) are picked up automatically.
- Log: `~/Library/Logs/cashdiff-collector.log`
- Run now: `launchctl kickstart gui/$(id -u)/com.cashdiff.collector`
- Uninstall both: `~/cashdiff-collector/agent/scripts/install-launchagent.sh --remove`

The GitHub workflow (`.github/workflows/collect.yml`) is now manual-only, which is useful for testing tests and code on CI. A run there fails when no prices are collected.

## How it works

- `src/collect.ts`: the main loop. It runs one queue per store in parallel; requests within a store run one after another.
- `src/http.ts`: polite fetching. It checks robots.txt before every request (and skips a store whose robots.txt can't be read), waits a random 2–5s or the store's `Crawl-delay` if that's longer, and uses 20s timeouts. HTTP errors never throw.
- `src/jsonld.ts`: finds a `Product` anywhere in the `ld+json` blocks (including nested, e.g. inside a MediaMarkt `BuyAction`) and reads its `Offer` / `AggregateOffer`.
- `src/price.ts`: turns `"1.299,00"`, `"159999.00"`, `1544.79` and so on into integer kuruş.
- `src/normalize.ts`: `normalizeUrl` and `productHash` (the reference implementation for every folder).
- `src/selectors.ts`: **store selectors**, tried when JSON-LD has no price. Each reads only the block that holds the product's own price (Vatan `product-detail-price-big`, Amazon's price-to-pay span in `#corePrice_feature_div`), so carousels, variants, list prices and installments are ignored. Stored with `source = 'embedded'`.
- `src/firecrawl.ts`: **Firecrawl fallback transport.** Our own polite fetch goes first (robots.txt, 2–5 s delays). Only when a store blocks it (403/429/503/timeout) or serves a page with no readable price (rendered by JavaScript), [Firecrawl](https://firecrawl.dev) fetches the page (`/v2/scrape`, `rawHtml`, from Turkey, `maxAge: 0` so never a cached price), and **our own JSON-LD and selector parsers read the price from that HTML**. Firecrawl is a transport, not a price source, so these reads keep `source = jsonld/embedded` and stay attestable. If a store blocks our robots.txt request (a bot wall, or a bad moment that used to cost a whole store for the night), robots.txt is read through Firecrawl too and **obeyed**: a Disallow is never bypassed, and an HTML bot page is not taken as robots.txt. Never used for gone pages (404/410) or the demo store. Off unless `FIRECRAWL_API_KEY` is set; `FIRECRAWL_MAX_PER_DAY` (default 15 per process) keeps the collector and the worker under the free 1,000 credits a month. The collector prints how many reads Firecrawl rescued.
- `src/llm.ts` + `src/pagetext.ts`: **LLM fallback**, last resort when neither JSON-LD nor a store selector finds a price. The page is cut down to a short excerpt (title, price meta tags, text around TL/₺ amounts) and sent to any OpenAI-compatible model (`LLM_BASE_URL`, `LLM_API_KEY`, `LLM_MODEL`; Gemini by default). **The answer is verified, never trusted:** the price text must appear verbatim in the excerpt and carry a TL marker, and we compute kuruş ourselves. Otherwise it's recorded as a parse failure with the reason. Stored with `source = 'llm'`. Only public product-page text is sent. Model: `gemini-3.5-flash-lite` (free tier). **LLM prices are data only: they are never attested and never used for the policy price check** (`docs/INTERFACES.md` §4). On Nov 18 it returned a TL amount that was on the page but belonged to another variant of a Vatan TV; that's why the selectors exist and why this rule exists.
- `src/analysis.ts` + `src/simulate.ts`: `npm run analysis`. Drop-rate analysis for the pitch: replays the collected prices through the agent's payout rules (`drops.ts`) as if someone had bought at each read. Results and caveats: `docs/DROP_ANALYSIS.md`.
- `src/report.ts`: `npm run report [-- --days 3]`. Per-store success rate, how prices were read (jsonld/embedded/llm), top failure reasons.
- `src/chain.ts`: Anchor client for the program, built from `program/idl/cashdiff.json` and signed with the agent key.
- `src/policy.ts` + `src/policy-worker.ts`: the policy worker (see above).
- `src/rate.ts`: the rate keeper (INTERFACES §11). Every 10 min: CoinGecko USDC/TRY is the rate, checked against Binance USDC/TRY and USDT/TRY and BtcTurk USDT/TRY (their median within 2%); if CoinGecko can't be read, the exchanges' median (needs 2 within 2%) → `update_rate` when it moved ≥ 0.1% or is ≥ 30 min old, never more than the program's per-update limit. Every read goes to `fx_rates`. Until the program has `update_rate`, it only records.
- `src/jury.ts`: **jury mode**, off unless `JURY_MODE=1`. A minute after a demo-store policy goes active, it lowers that demo product's price to 90% of what was paid (10 TL steps), so the drop watcher pays a judge with nobody at the admin panel. When no policy on the product waits any more, it puts back the starting price, but only a price it set itself; a price set by hand in `/admin` is left alone. It keeps no state, so a restart can't strand a dropped price.
- `src/drops.ts` + `src/watch.ts`: the drop watcher (see above).
- `src/contribute.ts`: commission contributions (see above).
- `src/sink.ts`: writes to Supabase, or to a JSONL file for dry runs.
- `src/shadow.ts`: the collector also reads Vatan and MediaMarkt products that testers recorded in shadow mode in the last 30 days (`shadow_purchases`, `docs/INTERFACES.md` §10), so their later prices are collected too.
- `src/discover.ts`: builds candidate product URLs from store category pages and sitemaps (`npm run discover`).

Failures are logged to `fetch_failures` with a stage (`robots` / `http` / `parse`). Each run writes a per-store summary to `collector_runs`.

## Stores

| Store | Status |
|---|---|
| Vatan, MediaMarkt | In `products.csv`; JSON-LD works |
| Amazon.com.tr | HTML-only prices, read by the Amazon selector (LLM as last resort). Data only, not a policy store |
| Trendyol | Parser works, but Cloudflare blocks server-side requests from the agent |
| Hepsiburada, n11, Teknosa | Blocked by bot protection; extension only |
| Demo store (`demo-store/`) | Ours. `localhost` and `127.0.0.1` are recognized; set `DEMO_STORE_HOST` for the deployed host |

We never try to get around bot protection.
