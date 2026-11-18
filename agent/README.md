# agent/

The price agent. **v1 is the collector only:** it reads `products.csv`, fetches each product page politely, reads the price (schema.org JSON-LD, then a store-specific selector, then an LLM as last resort), and stores it in Supabase. Drop detection, attestations and claims come later this week (see `docs/TEAM_PLAN.md`).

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

## Scheduled runs (Mac LaunchAgent)

Vatan and MediaMarkt return 403 to GitHub Actions (data-center IPs), so the 8h schedule runs on a Mac instead. It uses a dedicated clone outside Desktop/Documents, because iCloud stalls `node_modules` and macOS blocks background jobs from reading those folders.

```bash
git clone https://github.com/barisparlakk/Cashdiff.git ~/cashdiff-collector
cp <your checkout>/agent/.env ~/cashdiff-collector/agent/.env
~/cashdiff-collector/agent/scripts/install-launchagent.sh
```

- It runs at 00:17, 08:17 and 16:17. If the Mac is asleep, launchd runs it once on wake.
- Each run does `git pull --ff-only` first, so changes merged to `main` (for example `products.csv`) are picked up automatically.
- Log: `~/Library/Logs/cashdiff-collector.log`
- Run now: `launchctl kickstart gui/$(id -u)/com.cashdiff.collector`
- Uninstall: `~/cashdiff-collector/agent/scripts/install-launchagent.sh --remove`

The GitHub workflow (`.github/workflows/collect.yml`) is now manual-only, which is useful for testing tests and code on CI. A run there fails when no prices are collected.

## How it works

- `src/collect.ts`: the main loop. It runs one queue per store in parallel; requests within a store run one after another.
- `src/http.ts`: polite fetching. It checks robots.txt before every request (and skips a store whose robots.txt can't be read), waits a random 2–5s or the store's `Crawl-delay` if that's longer, and uses 20s timeouts. HTTP errors never throw.
- `src/jsonld.ts`: finds a `Product` anywhere in the `ld+json` blocks (including nested, e.g. inside a MediaMarkt `BuyAction`) and reads its `Offer` / `AggregateOffer`.
- `src/price.ts`: turns `"1.299,00"`, `"159999.00"`, `1544.79` and so on into integer kuruş.
- `src/normalize.ts`: `normalizeUrl` and `productHash` (the reference implementation for every folder).
- `src/selectors.ts`: **store selectors**, tried when JSON-LD has no price. Each reads only the block that holds the product's own price (Vatan `product-detail-price-big`, Amazon's price-to-pay span in `#corePrice_feature_div`), so carousels, variants, list prices and installments are ignored. Stored with `source = 'embedded'`.
- `src/llm.ts` + `src/pagetext.ts`: **LLM fallback**, last resort when neither JSON-LD nor a store selector finds a price. The page is cut down to a short excerpt (title, price meta tags, text around TL/₺ amounts) and sent to any OpenAI-compatible model (`LLM_BASE_URL`, `LLM_API_KEY`, `LLM_MODEL`; Gemini by default). **The answer is verified, never trusted:** the price text must appear verbatim in the excerpt and carry a TL marker, and we compute kuruş ourselves. Otherwise it's recorded as a parse failure with the reason. Stored with `source = 'llm'`. Only public product-page text is sent. Model: `gemini-3.5-flash-lite` (free tier). **LLM prices are data only: they are never attested and never used for the policy price check** (`docs/INTERFACES.md` §4). On Nov 18 it returned a TL amount that was on the page but belonged to another variant of a Vatan TV; that's why the selectors exist and why this rule exists.
- `src/report.ts`: `npm run report [-- --days 3]`. Per-store success rate, how prices were read (jsonld/embedded/llm), top failure reasons.
- `src/sink.ts`: writes to Supabase, or to a JSONL file for dry runs.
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
