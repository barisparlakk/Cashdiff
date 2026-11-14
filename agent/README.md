# agent/

The price agent. **v1 is the collector only:** it reads `products.csv`, fetches each product page politely, reads the price from schema.org JSON-LD, and stores it in Supabase. Drop detection, attestations and claims come later this week (see `docs/TEAM_PLAN.md`).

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

In production it runs on GitHub Actions every 8h (`.github/workflows/collect.yml`), using the repo secrets `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`. You can also start it by hand from the Actions tab.

## How it works

- `src/collect.ts`: the main loop. It runs one queue per store in parallel; requests within a store run one after another.
- `src/http.ts`: polite fetching. It checks robots.txt before every request (and skips a store whose robots.txt can't be read), waits a random 2–5s or the store's `Crawl-delay` if that's longer, and uses 20s timeouts. HTTP errors never throw.
- `src/jsonld.ts`: finds a `Product` anywhere in the `ld+json` blocks (including nested, e.g. inside a MediaMarkt `BuyAction`) and reads its `Offer` / `AggregateOffer`.
- `src/price.ts`: turns `"1.299,00"`, `"159999.00"`, `1544.79` and so on into integer kuruş.
- `src/normalize.ts`: `normalizeUrl` and `productHash` (the reference implementation for every folder).
- `src/sink.ts`: writes to Supabase, or to a JSONL file for dry runs.
- `src/discover.ts`: builds candidate product URLs from store category pages and sitemaps (`npm run discover`).

Failures are logged to `fetch_failures` with a stage (`robots` / `http` / `parse`). Each run writes a per-store summary to `collector_runs`.

## Stores

| Store | Status |
|---|---|
| Vatan, MediaMarkt | In `products.csv`; JSON-LD works |
| Amazon.com.tr | Commented out in `products.csv` until the LLM fallback lands |
| Trendyol | Parser works, but Cloudflare blocks server-side requests from the agent |
| Hepsiburada, n11, Teknosa | Blocked by bot protection; extension only |

We never try to get around bot protection.
