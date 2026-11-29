# Sponsor tracks plan: Firecrawl + Pollar

> Written Thu Nov 26. For Barış and Selim. Goal: qualify for two extra tracks without risking the demo path.
> Hard stop: both integrations merged to `main` by **Fri Nov 27, 20:00**. Sat 28 is demo recording, so anything unfinished by then is cut (team rule: cut scope, never the demo path).

## Tracks we enter

| Track | Prize | Status | Owner |
|---|---|---|---|
| Solana | $5,000 | Qualifies (main entry) | both |
| Supabase | $100 / member | Qualifies (schema, RLS, auth, scheduled jobs) | Barış (mention it in README + deck) |
| **Firecrawl** | $1,197 / member | Needs integration, ~2–3 h | **Barış** (`agent/`) |
| **Pollar** | $500 | Needs integration, ~4–6 h | **Selim** (`web/`), setup by Barış |
| ElevenLabs | $897 / member | Ask CashDiff voice agent, plan in `docs/ASK_CASHDIFF.md` (Nov 28) | **Barış** (`web/`, Selim skims) |
| Solana Mobile, Byte | | Skip: no mobile app, not a game | |

---

## 1. Firecrawl (Barış, `agent/`)

**Requirement:** "Integrate Firecrawl and/or Firecrawl Alexandria into your product or workflow."

**What it does for us:** some real stores block or JS-render their product pages, so `politeFetch` gets a 403 or a page without a price. Firecrawl fetches the page for us (proxies, rendering), and **we still run our own deterministic parsers** (`extractJsonLd`, `extractWithSelector`) on the `rawHtml`. Those reads stay attestable, so the INTERFACES rule "only deterministic prices are attested" holds. Firecrawl is a transport, not a price source.

### Design

- New `agent/src/firecrawl.ts`: `firecrawlFetch(url): Promise<FetchResult>`. Same `FetchResult` shape as `politeFetch`, so callers don't change.
  - `POST https://api.firecrawl.dev/v2/scrape`, `Authorization: Bearer $FIRECRAWL_API_KEY`
  - Body: `{ url, formats: ["rawHtml"], onlyMainContent: false, location: { country: "TR", languages: ["tr-TR"] }, maxAge: 0, timeout: 30000 }`
  - `maxAge: 0`: never take a cached page. A cached price would be a wrong price.
  - Page status comes from `data.metadata.statusCode`, not from the HTTP status of the API call.
- In `http.ts`, `fetchPage(url)`: robots.txt check first (ours, Firecrawl doesn't document robots behaviour), then `politeFetch`. Fall back to `firecrawlFetch` only when it fails with 403/429/timeout, or when it gets HTML in which neither parser finds a price. Demo store never goes through Firecrawl (it's ours and must stay fast).
- Use `fetchPage` in `collect.ts` and `policy-worker.ts` (`readPrice`). `watch.ts` reads go through the same function.
- Log every Firecrawl call with `via: 'firecrawl'` in the run report. No schema change: `price_observations.source` stays `jsonld` / `embedded` because that's how the price was read.
- **Budget:** free plan is 1,000 credits/month (1 credit per `rawHtml` scrape). Cap with `FIRECRAWL_MAX_PER_RUN` (default 20) and skip Firecrawl when the cap is reached. Without `FIRECRAWL_API_KEY` the fallback is off and nothing changes.
- Optional, if time: also request the `product` format (Firecrawl's deterministic JSON-LD/microdata extraction) and log when it disagrees with our parser. Data only, never attested.

### Steps

1. [ ] Create a Firecrawl account, put `FIRECRAWL_API_KEY` in `agent/.env` and the LaunchAgent env; add it to `.env.example`. (15 min)
2. [ ] `firecrawl.ts` + unit test with a mocked response (statusCode 200 / 404 / API error). (45 min)
3. [ ] `fetchPage` in `http.ts`, wire into `collect.ts` and `policy-worker.ts`. (45 min)
4. [ ] Run the collector once against stores that block us today; note how many reads Firecrawl rescued. (30 min)
5. [ ] `agent/README.md` section + one line in `docs/INTERFACES.md` (fetch transport doesn't change `source`). PR, Selim skims. (20 min)

**Pitch line:** "When a store blocks our crawler, Firecrawl fetches the page and our deterministic parser reads the price. The model never decides how much money moves."
**Demo proof:** run report showing `N reads rescued via Firecrawl`, plus one real product page that only works through it.

---

## 2. Pollar (Selim, `web/`; setup by Barış)

**Eligible paths:** Pollar SDK (`@pollar/react`) and/or the Pollar MCP Gateway. We use both: MCP to set up the app, SDK in the dashboard.

**What it does for us:** today a user needs Phantom or Solflare before CashDiff can pay them. Most Turkish shoppers don't have one. With Pollar they sign in with Google or email and get a Solana wallet on the spot. Because the **agent** creates the policy and claims (INTERFACES §5: `user` is a plain pubkey, not a signer), the user's wallet only has to *receive* USDC. That's exactly what an embedded wallet is good at, and no on-chain or agent change is needed.

### Facts from the Pollar docs (checked Nov 26)

- `npm install @pollar/react @pollar/core` (0.12.x). Wrap with `<PollarProvider client={{ apiKey: "pub_testnet_..." }}>` in a client component. A `pub_testnet_` key means Solana **devnet**.
- `usePollar()` → `login({ provider: "google" })` or `login({ provider: "email", email })` (OTP), `wallets`, `logout`, `sendPayment`.
- The Solana address is the entry in `wallets` with `chain === "SOLANA"` (`wallet` alone is the Stellar one).
- `sendPayment({ chain: "SOLANA", destination, amount, mint })` with integer base units. Fees are only sponsored when the token is set to "sponsor transfers" in the Pollar app; otherwise the user needs SOL.
- Components: `WalletButton`, `WalletBalanceModal`, `SendModal`, `ReceiveModal`, `RampWidget`.
- **Not compatible with `@solana/wallet-adapter`**: Pollar doesn't expose a Wallet Standard wallet, and there's no documented way to sign an arbitrary Anchor transaction. So LP `deposit`/`withdraw` stays on wallet-adapter.
- **Ramps:** no TRY/Turkey listed; Solana ramps bridge via Circle CCTP; no testnet ramp for Solana found. Don't promise a live TRY cash-out.

### Open risks (check first, before writing code)

1. **Our USDC is a custom devnet mint** (`71bjK78E…7Lf6Y`, INTERFACES), not Circle's devnet USDC. Can Pollar enable a custom SPL mint for balances and sponsored transfers? If not: balances still show via our own `WalletBox`, and we skip sponsored send.
2. Does Google login work on the Vercel domain? (Pollar app needs `update_application_domains` with our domain.)

### Design

- **Keep wallet-adapter. Add Pollar next to it.** In the dashboard's "payout wallet" step: two options, "Sign in with Google — create a wallet for me" (Pollar) and "I have a wallet" (current flow). Whichever is used, the address goes into `users.wallet_address` exactly as today, so the extension, policy worker and agent don't change.
- After Pollar login: show the Solana address, USDC balance and a `SendModal` ("move your refunds to another wallet"). Show `RampWidget` as "Cash out (coming to TRY)", clearly labelled as not live in Turkey yet.
- LP page (`/pool`) stays on wallet-adapter.
- No change to `users` schema: `wallet_address` is already a base58 check (32–44 chars), which Pollar's Solana address passes.

### Steps

Barış (setup, ~1 h, today):
1. [ ] Create the Pollar app through the **MCP Gateway** (`mcp.api.pollar.xyz/mcp`, PAT with the needed scopes): `create_application`, enable Solana, `create_api_key` (testnet), add our Vercel domain + `localhost:3000`. Screenshot this for the submission (it's the second eligible path).
2. [ ] Check risk 1 (custom mint) with `enable_asset`. Send Selim the `pub_testnet_` key and the answer. Key goes in Vercel env as `NEXT_PUBLIC_POLLAR_API_KEY`, and in `web/.env.example` as an empty line.
3. [ ] Add a short §13 "Pollar wallet" to `docs/INTERFACES.md` (the address goes into `users.wallet_address`, same as any wallet; nothing else changes).

Selim (`web/`, ~4 h, Fri morning):
4. [ ] `PollarProvider` around the dashboard (next to `WalletProviders`, not instead of it).
5. [ ] "Sign in with Google" payout option → read the `SOLANA` wallet → save `users.wallet_address` (same call as the current save).
6. [ ] Wallet panel for Pollar users: address, USDC balance, `SendModal`; `RampWidget` with the "not live in TRY yet" label.
7. [ ] Test end to end on devnet: Pollar login → extension purchase → demo store price drop → agent claims → USDC visible in the Pollar wallet.
8. [ ] PR, Barış skims and tests locally.

**Pitch line:** "No crypto wallet needed: sign in with Google and your refunds land in a wallet made for you. Cash-out to a bank is the next step, through Pollar's ramps."
**Demo proof:** Pollar login in the live demo, and the refund arriving in that wallet.

---

## Timeline

| When | Barış | Selim |
|---|---|---|
| Thu 26 evening | Firecrawl steps 1–3; Pollar setup 1–3 | (bug fixes as planned) |
| Fri 27 morning | Firecrawl steps 4–5, PR | Pollar steps 4–6 |
| Fri 27 afternoon | Skim + test Pollar PR; deck: add Firecrawl and Pollar slides | Pollar step 7–8; deployment check |
| **Fri 27, 20:00** | **Go / no-go:** anything not merged is cut | |
| Sat 28 | Record the demo with Pollar login in it | |
| Sun 29 | Submit to Solana, Supabase, Firecrawl, Pollar | Repo public, README mentions both |

## Submission checklist

- [ ] README "Built with": Solana, Supabase, Firecrawl, Pollar, each with one line on what it does.
- [ ] Firecrawl form: where it's used (`agent/src/firecrawl.ts`), why (blocked stores), rescued-reads number.
- [ ] Pollar form: SDK (embedded wallet for payouts) + MCP Gateway (app setup), with screenshots.
- [ ] Demo video shows the Pollar login and the refund landing.
