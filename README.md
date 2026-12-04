# CashDiff

**Price dropped? Get the diff.** You buy something; if its price drops within 30 days, CashDiff pays you the difference in USDC on Solana, up to a cap. No forms and no claims to file: a price agent watches the product, and an on-chain program pays out when the drop holds.

Built for the Dev3pack hackathon (Nov 27–29, 2026). Everything runs on **Solana devnet** with test USDC, except the new save page (below), which uses Solana mainnet.

**Follow the project on X: [@cashdiffapp](https://x.com/cashdiffapp)** · Website: [cashdiff.com](https://www.cashdiff.com)

## New since Dec 1: Refund → savings (Long Tail hackathon)

> Our entry to **Long Tail** (CoinGecko API × Superteam, Consumer Apps track). Everything above and below this section is the CashDiff we built for Dev3pack in November; this section is the new, separate feature built from Dec 1.

A CashDiff refund lands as USDC. For a Turkish shopper that is a dollar, and Turkish savers already think in dollars and gold. The new **save page** ([cashdiff.com/app/save](https://www.cashdiff.com/app/save)) shows the refund in lira and lets the shopper keep it in dollars or swap it into **gold (XAUt0), Bitcoin (cbBTC) or SOL**, after comparing them in plain language:

[![The save page: four options, each with its lira price, a 30-day chart, a what-if, a liquidity check and holder notes](docs/images/save.png)](https://www.cashdiff.com/app/save)

- **What it would have done:** "₺500 put in 30 days ago would be ₺481.69 today", from each option's 30-day chart in lira.
- **Is it easy to swap?** "Yes. This amount barely moves the price", from the token's real liquidity on Solana.
- **Good to know:** whether the issuer can freeze or mint the token, how many wallets hold it, and whether a few wallets hold most of it.
- **Swap in one tap:** every card shows Jupiter's live price for the amount before any wallet is connected ("₺500 ≈ 0.002641 XAUt0 right now, per Jupiter"); the swap is signed in the shopper's own wallet. CashDiff never holds the money.
- **From the dashboard:** once refunds are paid, the dashboard says "You've got back ₺X so far. Save it →" and opens the page with that amount.

### How CoinGecko is used

CoinGecko data is the page: without it there's nothing to compare. All reads are on the server, cached for 5 minutes, and attributed on the page ("Data by CoinGecko API"). Code: [`web/lib/coingecko.ts`](web/lib/coingecko.ts), with the plain-language checks in [`web/lib/savings.ts`](web/lib/savings.ts) (unit-tested).

| Endpoint | What it powers |
|---|---|
| `/simple/price` (`vs_currencies=try`, 24 h change) | Each option's price in lira. USDC's lira price also converts the refund into USDC for the swap. |
| `/coins/{id}/market_chart` (`vs_currency=try`, 30 days) | The 30-day chart and the "₺X 30 days ago would be ₺Y today" line. |
| Onchain `/networks/solana/tokens/{mint}/pools` | "Easy to swap?": estimated price impact of this amount, from the reserves of the token's real Solana pools. Spam pools that claim billions with little trading are left out. |
| Onchain `/networks/solana/tokens/{mint}/info` | "Good to know": holders, top-10 share, mint and freeze authority. |

### How Solana is used

- **Mainnet tokens:** USDC, XAUt0 (Tether Gold), cbBTC (Coinbase Wrapped BTC) and SOL, all SPL tokens on Solana mainnet.
- **Swaps through Jupiter** (Swap API V2): our server asks Jupiter for an order, the shopper's wallet (Phantom or Solflare) signs it, and Jupiter lands it. The page links the transaction on Solscan. Our proxy only allows USDC into these three tokens, for 0.10–500 USDC, so it can't be used as a general swap API ([`web/lib/jupiter.ts`](web/lib/jupiter.ts), [`web/app/api/swap/`](web/app/api/swap)).
- **The refund pool stays on devnet.** The save page is mainnet; the CashDiff program, policies and payouts are unchanged.

The full contract is §15 of [`docs/INTERFACES.md`](docs/INTERFACES.md).

### Run it

```bash
cd web && cp .env.example .env.local && npm install && npm run dev
# then open http://localhost:3000/app/save
```

In `web/.env.local` (server-only; never committed):

| Variable | |
|---|---|
| `COINGECKO_API_KEY` | A paid CoinGecko key (the hackathon's Analyst key). Or set `COINGECKO_DEMO_API_KEY` to a free demo key. With neither, the page uses the keyless public API, which is rate-limited. |
| `JUPITER_API_KEY` | Optional. Without it, Jupiter allows 0.5 requests a second. |

## Demo

[![CashDiff demo video](https://img.youtube.com/vi/a9BSD2cNGzs/maxresdefault.jpg)](https://www.youtube.com/watch?v=a9BSD2cNGzs)

**▶ [Watch the demo on YouTube (2:46)](https://www.youtube.com/watch?v=a9BSD2cNGzs)**: a purchase in the demo store gets protected by the extension, the store drops the price, the voice agent explains the wait, and the refund lands in the shopper's wallet in USDC, every step on devnet.

| Landing | Dashboard | Pool |
|---|---|---|
| [![CashDiff landing page](docs/images/landing.png)](https://www.cashdiff.com) | [![Dashboard with a paid-out purchase](docs/images/dashboard.png)](https://www.cashdiff.com/app) | [![Pool page read live from devnet](docs/images/pool.png)](https://www.cashdiff.com/pool) |
| "Price dropped? Get the diff." | Protected purchases, price charts and payouts | Reserves, rules and payouts, read live from devnet |

**Why it matters:** we tracked 79 products at Vatan and MediaMarkt. About **1 in 4 purchases** saw a lower price within 3 days, and about half of those dips bounced back within a day. Paying only for drops that hold, CashDiff pays out on **4–5%** of purchases, at a cost of **0.06–0.10% of the price**: well inside a store's affiliate commission. Details in [`docs/DROP_ANALYSIS.md`](docs/DROP_ANALYSIS.md).

## Try it

| | |
|---|---|
| **Website** | https://www.cashdiff.com |
| **Dashboard** | https://www.cashdiff.com/app: sign in with an email code, see your protected purchases, price charts and payouts. No crypto wallet? Open one with Google or email (Pollar) |
| **Pool** | https://www.cashdiff.com/pool: reserves, room for new protections and recent payouts, read live from devnet |
| **Demo store** | https://demo.cashdiff.com: a store we control, so a price can be dropped on stage |
| **Extension** | [`extension/`](extension#readme): load it unpacked in Chrome |
| **X / Twitter** | [@cashdiffapp](https://x.com/cashdiffapp): the project's account |

### How the demo works

1. **Buy** a product in the demo store. There's no payment; it's a demo checkout.
2. On the order confirmation page, the CashDiff extension shows a **Korumaya al** (protect) card. One click sends the order to CashDiff.
3. The **price agent** reads the product page itself, checks the price matches, and co-signs a **policy** on-chain. The policy uses the agent's price, not the user's.
4. In the store's admin, the **price slider** drops the price.
5. The agent sees the lower price and records it on-chain as a signed **attestation**. A drop only counts once a second attestation, at least the policy's gap later, still shows it (24 hours in the real rule, 60 seconds on devnet for the demo).
6. The program's `claim` checks both attestations and pays `min(price difference, cap)` in USDC from the pool to the user's wallet, at the live TRY→USDC rate. The extension shows a notification and the dashboard shows the payout with its Solana Explorer link.

## Building in public

- **Real store data, not a mockup.** Since Nov 14 the collector has read real product pages three times a day: **3,673 price reads of 96 products** at Vatan, MediaMarkt and Amazon (as of Nov 29). The drop numbers above come from the first pass on the 79-product Vatan and MediaMarkt basket ([`docs/DROP_ANALYSIS.md`](docs/DROP_ANALYSIS.md)).
- **End to end on devnet.** Policies, attestations and payouts are on-chain and public: see the [program on Solana Explorer](https://explorer.solana.com/address/F4hYmbfuoiiu7JHu5Tn7E3EZyeqUbnFianqK92rRosJb?cluster=devnet) and the live [pool page](https://www.cashdiff.com/pool).
- **Built in the open.** This repo is public with its full history: [170+ commits](https://github.com/barisparlakk/Cashdiff/commits/main) and [65+ merged pull requests](https://github.com/barisparlakk/Cashdiff/pulls?q=is%3Apr+is%3Amerged) since Nov 14, each skimmed by the other teammate.
- **Waitlist:** **27 signups** on [cashdiff.com](https://www.cashdiff.com).
- **Updates on X:** [@cashdiffapp](https://x.com/cashdiffapp).

## Architecture

```mermaid
flowchart TB
  subgraph Browser
    EXT["Chrome extension<br/>(order page card, popup)"]
    WEB["Web app (Vercel)<br/>/app dashboard · /pool"]
  end

  subgraph Supabase
    EF["Edge Function<br/>create-policy"]
    DB[("Postgres<br/>policy_requests · policies<br/>price_observations · claims<br/>fx_rates · affiliate_events")]
  end

  subgraph Agent["Price agent (Mac)"]
    PW["Policy worker"]
    COL["Collector<br/>(every 8 h)"]
    DW["Drop watcher<br/>(every 60 s)"]
    RK["Rate keeper<br/>(every 10 min)"]
    CJ["Commission job<br/>(every minute)"]
  end

  subgraph Solana["Solana devnet"]
    PROG["cashdiff program<br/>(Anchor)"]
    VAULT[("Pool vault<br/>test USDC")]
  end

  STORE["Demo store<br/>admin price slider<br/>mock affiliate network"]
  WALLET["User's wallet"]

  STORE -- "order page" --> EXT
  EXT -- "protect this order" --> EF --> DB
  DB -- "pending request" --> PW
  PW -- "reads product page" --> STORE
  PW -- "create_policy (agent signs)" --> PROG
  COL -- "price reads" --> DB
  DW -- "re-reads price" --> STORE
  DW -- "submit_attestation ×2, claim" --> PROG
  RK -- "update_rate (TRY→USDC)" --> PROG
  PROG -- "payout" --> VAULT -- "USDC" --> WALLET
  STORE -- "affiliate events" --> DB
  DB -- "confirmed commissions" --> CJ
  CJ -- "contribute (USDC)" --> PROG
  WEB -- "reads" --> DB
  WEB -- "reads pool and payouts" --> PROG
```

- **Why the agent signs policies:** the user could otherwise claim any purchase price. The agent co-signs with the price it observed itself, within ±2% of what the user paid.
- **Why two attestations:** a flash sale or a page error shouldn't pay out. The drop has to hold across two observations a full gap apart, both inside the 30-day window.
- **Why a pool with an exposure limit:** every open policy reserves its cap. New policies are refused when open caps would exceed a share of the reserves, so a Black Friday wave of drops can't drain the pool.
- **Where the money comes from:** affiliate commissions from the stores fund the pool, so protection is free for users. For the hackathon the affiliate network is simulated inside the demo store, and the agent pays each confirmed commission into the pool with `contribute`. The devnet pool was seeded with test USDC.

The contracts between the parts (account layouts, units, the attestation rules, the API) are in [`docs/INTERFACES.md`](docs/INTERFACES.md).

## Devnet addresses

| | Address |
|---|---|
| Program | [`F4hYmbfuoiiu7JHu5Tn7E3EZyeqUbnFianqK92rRosJb`](https://explorer.solana.com/address/F4hYmbfuoiiu7JHu5Tn7E3EZyeqUbnFianqK92rRosJb?cluster=devnet) |
| Pool | [`6Ax4w8VTuXi8tzZs8i613fsRYKnwTx6XM6gZtM8Pcs15`](https://explorer.solana.com/address/6Ax4w8VTuXi8tzZs8i613fsRYKnwTx6XM6gZtM8Pcs15?cluster=devnet) |
| Vault | [`3c4ibbh5HSMAgVr1v2JHJFZui18WqMmjL6LLbvvggrpA`](https://explorer.solana.com/address/3c4ibbh5HSMAgVr1v2JHJFZui18WqMmjL6LLbvvggrpA?cluster=devnet) |
| Test USDC mint | [`71bjK78Ev17vVR9v5sBKC4MGGFvLXqCRrhhNAtL7Lf6Y`](https://explorer.solana.com/address/71bjK78Ev17vVR9v5sBKC4MGGFvLXqCRrhhNAtL7Lf6Y?cluster=devnet) |
| Agent | [`41bWnXuUpGY6vYEhD9fq4eY1TrpdgUVpLMcDW5CZm9eS`](https://explorer.solana.com/address/41bWnXuUpGY6vYEhD9fq4eY1TrpdgUVpLMcDW5CZm9eS?cluster=devnet) |

The IDL is [`program/idl/cashdiff.json`](program/idl/cashdiff.json), with TypeScript types in [`program/idl/cashdiff.ts`](program/idl/cashdiff.ts).

## Repo map

| Folder | What |
|---|---|
| [`program/`](program#readme) | Anchor program: pool, LP shares, policies, attestations, claims; tests and devnet scripts |
| [`web/`](web#readme) | Next.js site: landing page, dashboard, pool page, save page |
| [`agent/`](agent#readme) | Price agent: collector, policy worker, drop watcher, rate keeper |
| [`supabase/`](supabase#readme) | Schema, migrations and Edge Functions |
| [`extension/`](extension#readme) | Chrome extension (Manifest V3) |
| [`demo-store/`](demo-store#readme) | Demo store with an admin price slider and a mock affiliate network |
| [`docs/`](docs) | Product brief, team plan and the interfaces between folders |

## Run it locally

Each folder's README has the details. In short:

```bash
# Program: build and run the tests in Docker
cd program && ./scripts/docker.sh "yarn install && anchor test"

# Web app
cd web && cp .env.example .env.local && npm install && npm run dev

# Demo store
cd demo-store && cp .env.example .env.local && npm install && npm run dev

# Agent (unit tests)
cd agent && npm install && npm test
```

## What's simulated for the hackathon

- **Devnet and test USDC.** No real money moves in the refund flow. The test USDC mint is ours. The save page is the exception: its prices and swaps are real, on mainnet, with the shopper's own USDC.
- **The affiliate network.** Commissions are simulated inside the demo store (pending, then confirmed or reversed). On real Turkish stores the extension runs in **shadow mode**: it records real purchases and prices, without affiliate links, so we can compare the commission we would have earned with what we would have paid out.
- **One trusted price feed.** The agent is a single signer. Its attestations are on-chain and the program checks them, but you trust the agent's reads.
- **A shorter gap on devnet.** The real rule is 24 hours between the two attestations; the devnet pool uses 60 seconds so the demo fits on stage.

## Built with

- **[Solana](https://solana.com)**: the Anchor program holds the pool, the policies and the price attestations, and pays refunds in USDC (devnet).
- **[CoinGecko API](https://www.coingecko.com/en/api)**: prices in lira, 30-day charts, Solana pool liquidity and token holder data for the save page ([`web/lib/coingecko.ts`](web/lib/coingecko.ts)).
- **[Jupiter](https://jup.ag)**: the save page's swaps on Solana mainnet, signed in the shopper's own wallet ([`web/lib/jupiter.ts`](web/lib/jupiter.ts)).
- **[Supabase](https://supabase.com)**: Postgres with row-level security for purchases, prices, claims and commissions; email-code auth shared by the dashboard and the extension; Edge Functions for `create-policy` and the sign-in handoff.
- **[Firecrawl](https://firecrawl.dev)**: when a store blocks our crawler or renders its price with JavaScript, Firecrawl fetches the page and our own parser reads the price, so the read stays deterministic and attestable ([`agent/src/firecrawl.ts`](agent/src/firecrawl.ts)).
- **[Pollar](https://pollar.xyz)**: shoppers without a crypto wallet sign in with Google or email and get a Solana wallet for their refunds ([`web/app/app/PollarWallet.tsx`](web/app/app/PollarWallet.tsx)).
- **[ElevenLabs](https://elevenlabs.io)**: Agents — a voice agent with one read-only client tool explains a dashboard purchase's protection status ([`web/app/app/AskCashDiff.tsx`](web/app/app/AskCashDiff.tsx)).

## Team

- **Selim** ([@fylexcon](https://github.com/fylexcon)): Solana program and web app
- **Barış** ([@barisparlakk](https://github.com/barisparlakk)): agent, extension, demo store, data and pitch

Project account on X: [@cashdiffapp](https://x.com/cashdiffapp)
