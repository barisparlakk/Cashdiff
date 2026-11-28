# CashDiff — Product Brief

> Product context for the team and for Claude Code. Referenced from `CLAUDE.md`. Schedule and ownership: `docs/TEAM_PLAN.md`.

## One-liner

**You buy something; if the price drops within 30 days, CashDiff automatically pays you the difference in USDC on Solana.**

- EN: "Price dropped? Get the diff."
- TR: "Fiyat düşerse, farkı cebine."
- Pitch: "CashDiff: automatic price-drop refunds, settled on Solana."

## Context

- **Event:** Dev3pack Global Hackathon (Solana, university). Runs **Nov 27–29, 2026**, submission **Sunday Nov 29**.
- **Team:** 2 developers, both building with Claude Code.
- **Market:** Turkish e-commerce first (Hepsiburada, Trendyol, etc.). English brand, Turkish UI and slogans.
- **Status (Nov 14, 2026):** GitHub repo created; "Coming soon" page on Vercel. No product code yet.
- **Network:** Solana **devnet** for the hackathon. Optional tiny mainnet layer later (see "Real users").

## The problem

Turkish shoppers regularly buy something and see the price drop days later, especially around campaign periods like Black Friday / Efsane Cuma. Complaint sites are full of "fiyat farkı iadesi" (price difference refund) requests, and marketplaces handle them inconsistently, often refusing. Boyner offers a 30-day "İndirim Korumalı Alışveriş" for its own store, which shows the concept works, but nobody offers it across stores. Existing tools (FiyatKaçtı?, OnuAl) only track prices and send alerts; none pay you.

**CashDiff's edge:** it doesn't just alert you, it pays you automatically.

## How it works (user flow)

1. User signs up on the CashDiff web app and connects a Solana wallet (Phantom/Solflare).
2. User installs the **CashDiff Chrome extension** and logs in (shares the site session).
3. On a supported store's order confirmation page, the extension reads product, price, order ID and date and creates a **policy**.
4. The **price agent** checks the product's price on a schedule for 30 days.
5. If the price drops and stays lower across **two observations ≥24h apart**, the agent submits attestations and the on-chain `claim()` pays the user `min(price difference, cap)` in USDC from the pool.
6. User gets a notification ("Your headphones dropped 250 TL. You've been paid $5.") and sees it in payout history.

### Example scenario (devnet)

- Day 0: Ayşe buys headphones on Hepsiburada for 2,400 TL. The extension detects it; the agent confirms 2,400 TL and co-signs the policy (30 days, $5 cap).
- Days 1–15: agent records observations; price flat.
- Day 16: price drops to 2,150 TL → first attestation. Day 17: still 2,150 TL → second attestation.
- `claim()` runs: diff 250 TL ≈ $7, capped at $5 → 5 devnet USDC sent to her wallet.

## Architecture

### 1. Solana program (Anchor, devnet)

Accounts:
- **Pool** — USDC vault, LP shares, `reserves`, `outstanding_exposure` (sum of open caps).
- **Policy** (one per purchase) — user, product ID hash, purchase price, start, expiry (start + 30d), payout cap, premium (0 for now), status.
- **PriceAttestation** — price observation signed by the agent's key (product hash, price, timestamp).

Instructions:
- `initialize_pool`, `deposit` / `withdraw` (LP)
- `create_policy` — **requires agent co-signature** with the agent's observed price at purchase time (prevents users inflating purchase price). Must enforce exposure limit: `outstanding_exposure + cap <= reserves * max_ratio`.
- `submit_attestation` — agent-signed.
- `claim` — verifies two attestations for the policy's product, both after policy start and before expiry, ≥24h apart, both below purchase price; pays `min(purchase_price - attested_price, cap)`; marks policy paid. Signed by the agent or the policy's user (not anyone: a third party could settle a policy early on a tiny dip; see `docs/INTERFACES.md` §4).
- `expire_policy` — releases exposure after expiry.

Prices: store as integer minor units (kuruş) plus currency; convert to USDC at a fixed/configured rate for the hackathon.

### 2. Price agent (TypeScript, Node 22) — `agent/`

- Scheduled fetch of each tracked product URL (GitHub Actions cron or Supabase scheduled function, every ~8h).
- **Parse schema.org `Product`/`Offer` JSON-LD first** (price, currency, availability, seller). **LLM extraction only as fallback**, returning strict JSON.
- Respect `robots.txt`, random 2–5s delays, normal user-agent; log failures, never crash the run.
- Drop detector: applies the 24h rule and first-party/seller checks, then signs attestations and submits/triggers claims.
- Agent signing key lives only in env/secrets.

### 3. Supabase

Tables (start minimal, extend as needed):
- `products` (id, url unique, store, title, created_at)
- `price_observations` (id, product_id, price, currency default 'TRY', in_stock, seller, observed_at)
- `users` (id, wallet_address — **no names/addresses**)
- `policies` (mirror of on-chain policy + order ID, store)
- `claims` (policy_id, amount, tx_signature, status)
- `affiliate_events` (simulated: sale_pending / confirmed / reversed, commission)

### 4. Chrome extension — `extension/`

- Manifest V3. **Request host permissions only for supported stores** (+ demo store), never "all sites".
- Detects order confirmation pages; extracts product, price, order ID; creates the policy via backend.
- Shows "Protect this purchase with CashDiff".
- Affiliate links only on **explicit user click**, never silent (Chrome Web Store rules tightened after the Honey scandal).
- Collect only what's needed. No browsing history.
- Supports 1–2 real stores + the demo store.

### 5. Web app — `web/` (Next.js, Vercel)

- Landing page (currently "Coming soon").
- Dashboard: protected items with price charts, payout history, wallet connect.
- Pool page: reserves, outstanding exposure, payouts, drop-rate stats.
- Shadow-revenue view (see Business model).

### 6. Demo store — `demo-store/` (Next.js)

- A store we control with an **admin price slider** to drop a price live on stage.
- Built-in **mock affiliate system**: `?aff=cashdiff` links set a cookie; checkout records sale + 4% commission; a mock network sends webhooks to our backend: pending → confirmed (after fake return window) or → reversed (admin "return order" button). Confirmed commissions get deposited into the pool as devnet USDC.

### Out of scope / stretch

- Expo mobile app (only if the hackathon requires mobile; otherwise extension + web).
- ElevenLabs "Ask CashDiff" voice agent (stretch, `docs/ASK_CASHDIFF.md`).
- Receipt-screenshot OCR (replaced by the extension).

## Repo layout (monorepo)

```
program/      Anchor program + tests
agent/        price collector, drop detector, attester
extension/    Chrome extension (MV3)
web/          Next.js app (landing, dashboard, pool page)
demo-store/   Next.js demo store + mock affiliate network
supabase/     migrations
docs/         this file and other docs
```

## Risk and fraud rules

| Risk | Mitigation |
|---|---|
| Fake/inflated purchase price | Agent co-signs policy with its own observed price |
| Agent is single point of trust | Attestations stored on-chain, `claim()` verifies them; disclose single trusted feed honestly |
| Buy → claim → return | The agent holds back its `claim` until the store's return window has passed / the affiliate commission is confirmed. Known limit: this isn't enforced on-chain (`docs/INTERFACES.md` §4) |
| Adverse selection (insuring items about to go on sale) | Blackout or reduced caps around known sale events; flagged in pitch |
| Correlated drops (Black Friday) draining pool | Exposure limit in `create_policy`; low caps ($5 during beta) |
| Flash/fake listings | 24h rule (two attestations ≥24h apart), first-party/seller checks |

## Business model

1. **Affiliate-funded (primary, launch model):** users buy through CashDiff links; the store pays a commission (typically 1–8%, electronics often 1–3%). Commission funds the pool, so protection is **free for users**. Profit when `avg commission > drop rate × avg payout` (e.g. $2 vs 30% × $4 = $1.20 → ~$0.80/purchase). Also gives verified purchases, and returns cancel commissions.
2. **Pool yield:** idle USDC lent on Solana (e.g. Kamino, MarginFi); small fee.
3. **Merchant "lowest price guarantee" badges (long-term):** merchants pay CashDiff to run their guarantee; the merchant funds payouts and carries the risk; avoids insurance framing. Most scalable.
4. Premiums (users paying for coverage) are **not** used: that looks like insurance and is regulated.

### Hackathon approach (no real affiliate account yet)

- **Simulation:** full money loop on the demo store with the mock affiliate network.
- **Shadow mode:** on real Turkish stores, the extension tracks real purchases without affiliate links; backend computes the commission we *would* have earned (published category rates) vs. actual payouts → real unit-economics data.
- Pitch line: "Commissions are simulated; on real stores we tracked X purchases and would have earned Y vs Z in payouts."

## Real users before submission

- Goal: 15–20 students test with real purchases on real stores.
- Default: devnet USDC payouts (free).
- Optional: small mainnet layer, 5–10 real payouts of $2–5 funded by us (~$30), to say "these users got real USDC back". No premiums charged; framed as a free, capped beta rebate.
- Waitlist on the landing page.

## Legal / compliance notes (not legal advice)

- **KVKK:** purchase data is personal data. Collect the minimum (product, price, date, wallet address; no names/addresses), add a simple privacy notice (aydınlatma metni). Cloud services abroad (Supabase, Vercel, LLM APIs) raise cross-border transfer questions → talk to a lawyer before real launch.
- **Store ToS:** reading pages in the user's own session is generally fine; mass automated scraping is where objections come from. Keep crawling polite and limited.
- **Affiliate programs** often restrict cashback/incentive publishers; check each program. Amazon Associates bans rebates.
- Post-hackathon: sole proprietorship (şahıs şirketi) for receiving commissions; affiliate applications (Admitad, Awin, Impact; Turkish programs like Hepsiburada/Trendyol); TÜRKPATENT check for "cashdiff" in classes 9, 35, 36, 42.

## Brand

- **Name:** CashDiff (camel case). Domain: `cashdiff.com`. Optional Turkish marketing domain: `farkal.net` (redirect).
- **Naming history:** Dropback dropped (dropback.com is a YC-backed sports company; dipback.com is the same idea for flights). Farkal considered (strong in Turkish, `.com` taken).
- **Logo:** dropped-dot wordmark, lowercase **"cashdıff"**: the dotless ı with a small triangle as its dot (the "dropped" dot).
- **Font:** Outfit Bold for the wordmark.
- **Colors:** yellow, navy blue, white, black. App icon on navy background.
- **Tone:** clear, confident, consumer-friendly. Turkish UI copy for local users.

### SEO

- EN title: "CashDiff – Get Paid When Prices Drop After You Buy"
- TR title: "CashDiff – Aldığın Ürünün Fiyatı Düşerse Farkı Cebine"
- TR keywords: fiyat farkı iadesi, fiyat düştü iade, indirim koruma, fiyat koruma, fiyat takip, Hepsiburada fiyat farkı, Trendyol fiyat farkı

## Team split (2 devs)

> Superseded by `docs/TEAM_PLAN.md`: Selim owns `program/` + `web/`; Barış owns `agent/`, `supabase/`, `extension/`, `demo-store/`, data and pitch.

- **Dev A — backend & on-chain:** price collector/agent, Anchor program + tests, Supabase schema/jobs, pool math and data analysis.
- **Dev B — frontend & product:** Chrome extension, demo store + mock affiliate flow, web app (dashboard, wallet, payouts), pitch deck, demo video, test-user recruiting.
- Work in separate folders to avoid merge conflicts; keep shared conventions in `CLAUDE.md`.

## Plan (remaining)

- **Now → Nov 18:** price collector running daily on ~100 products (data accumulates from day one); Anchor v0 (pool, policy, claim) with tests; demo store + extension prototype.
- **Nov 19–23:** agent attestations → on-chain claims → payouts end to end; web app with wallet + payouts; mock affiliate loop on demo store.
- **Nov 24–26:** edge cases (caps, 24h rule, exposure limits), shadow-mode numbers, test users, pool-math slide (use historical price data for drop rates; our short November dataset is biased by sales), pitch deck, demo rehearsal.
- **Nov 27–29:** final polish, record demo video, submit Sunday.
- **Check Dev3pack rules** on pre-built code and open-source requirements.

### Demo script

Extension detects a purchase on the demo store → policy appears in the dashboard → admin slider drops the price → agent attests (24h rule compressed for demo) → USDC payout lands → notification.

## Pitch points

- Why the big players quit (Citi Price Rewind, Paribus, Earny): fraud and cost. Our fixes: caps, 24h rule, first-party listings, agent-verified purchase price, affiliate funding.
- Proven elsewhere: Boyner's 30-day guarantee, dipback for flights. We bring it cross-store with on-chain, automatic payouts.
- Honest limits: single trusted price feed for now; devnet; simulated commissions.
- Next step: merchant-funded "lowest price guarantee" badges.

## Engineering conventions

- **Never add AI attribution** (Co-Authored-By, "Generated with Claude Code") to commits, PRs or files. Claude must not appear as a contributor.
- Secrets only in `.env` (gitignored) with `.env.example` committed: Supabase URL/service key, LLM key, agent signing key. Never commit keys.
- Repo is private during development, public before submission.
- Keep code simple and readable; short README per folder.
