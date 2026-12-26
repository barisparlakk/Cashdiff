# CashDiff

**Price dropped? Get the diff.** CashDiff tracks prices for 30 days after a purchase. If the price drops and stays lower, the Solana program automatically pays the difference on the first confirmed drop. Shoppers do not need to file a claim.

The public beta runs on Solana devnet and pays up to **5 test USDC per purchase**. The standard confirmation interval is 24 hours. The devnet demo uses 20 seconds.

CashDiff received the **Best App Overall on Solana** award at Dev3pack in November 2026.

[Website](https://www.cashdiff.com) · [Setup guide](https://www.cashdiff.com/start) · [@cashdiffapp on X](https://x.com/cashdiffapp)

## CashDiff for Seeker (Long Tail, Seeker Mobile Apps track)

A native Android app, built from the official Solana Mobile template since 6 December. Share a purchase from a store app to CashDiff; if the price drops and stays down, the difference lands in your Seeker wallet as test USDC on devnet, with a push. CoinGecko data sets the payout rate and shows whether the price dropped or only the lira moved.

- **Download:** [the latest APK on GitHub Releases](https://github.com/barisparlakk/Cashdiff/releases/latest) (Android).
- **Try it in two minutes:** in the app, tap **Buy from the demo store**, place the free demo order, tap **Protect it in the CashDiff app**, then **Protect** and sign in with your wallet. The app follows the phone's language, so a phone set to Turkish shows **Demo mağazadan al**, **CashDiff uygulamasında koru** and **Koru**. About a minute after the purchase is protected, the demo store lowers that product's price by itself (jury mode), and the refund arrives as test USDC with a push. Signing is free and works with an empty wallet: use Solana Mobile's Fake Wallet, or Phantom with Testnet mode on.
- **How CoinGecko API is used:**
  - The **payout rate**: every 10 minutes the price agent reads CoinGecko's USDC price in lira and writes it to the on-chain pool, checked against Binance and BtcTurk ([`agent/src/rate.ts`](agent/src/rate.ts)). Each refund in USDC is the lira difference at that rate.
  - **"Did the price drop, or the lira?"**: each product's price history in lira and in dollars, from our own store reads and CoinGecko's USDC/TRY history.
  - **"What your refund is really worth"**: each USDC refund in lira on the day it was paid, next to the same USDC in lira today.
  - The key stays in a Supabase Edge Function ([`supabase/functions/market`](supabase/functions/market)); the APK has none. Every view with CoinGecko numbers credits CoinGecko. Details: [mobile/README](mobile#how-coingecko-api-is-used).
- **How Solana Mobile is used:** Mobile Wallet Adapter through Seeker Connect, with Sign In With Solana as the account (no email); the Seeker Genesis Token badge; Digital Asset Links for the dApp identity; refunds paid on-chain by our Anchor program on devnet. Details: [mobile/README](mobile#how-solana-mobile-is-used).
- **Built since 1 December:** everything in [`mobile/`](mobile#readme), the CoinGecko proxy, push on payout, the CoinGecko payout rate and jury mode. The browser extension, web dashboard and program existed before. See [What we built since Dec 1](mobile#what-we-built-since-dec-1).
- **Setup:** [`mobile/.env.example`](mobile/.env.example) and [Run it on an emulator](mobile#run-it-on-an-emulator).


## Demo

[![CashDiff demo video](https://img.youtube.com/vi/a9BSD2cNGzs/maxresdefault.jpg)](https://www.youtube.com/watch?v=a9BSD2cNGzs)

[Watch the demo on YouTube (2:46)](https://www.youtube.com/watch?v=a9BSD2cNGzs). The demo shows how the extension protects an order, how the voice agent explains the confirmation interval after a price drop and how the shopper receives test USDC on Solana devnet.

| Landing | Dashboard | Pool |
|---|---|---|
| [![CashDiff landing page](docs/images/landing.png)](https://www.cashdiff.com) | [![Dashboard with a paid-out purchase](docs/images/dashboard.png)](https://www.cashdiff.com/app) | [![Pool page read live from devnet](docs/images/pool.png)](https://www.cashdiff.com/pool) |
| "Price dropped? Get the diff." | Protected purchases, price charts and payouts | Reserves, rules and payouts, read live from devnet |

We simulated purchases using prices collected at Vatan and MediaMarkt from 14 November to 22 December, replayed through the agent's own payout rules. Within 30 days, about **43% of purchases** (95% interval 34–53%, across 80 products) qualified for a payout under the 24-hour rule. With the 5 USDC cap this costs **0.52% of the purchase price** (0.38–0.72%) but covers only about **9% of the price drop**; without the cap it would cost **3.27%** (2.44–4.41%), above the 1–3% commission we assume. The 30-day figure rests on purchases made 14–22 November, so it includes Black Friday; see the [price analysis](docs/DROP_ANALYSIS.md) for the method and limitations.

Under the proposed business model, store commissions on sales through CashDiff links would fund payouts. Commissions are currently simulated on devnet.

## Get started

| | |
|---|---|
| **Website** | https://www.cashdiff.com |
| **Dashboard** | [Sign in with an email code](https://www.cashdiff.com/app) to view protected purchases, charts and payouts. Connect Phantom or create a wallet with Google or email through Pollar. |
| **Pool** | [View reserves, available capacity and recent payouts](https://www.cashdiff.com/pool) on Solana devnet. |
| **Demo store** | [Open the demo store through CashDiff](https://demo.cashdiff.com/?aff=cashdiff&lang=en) so the order qualifies for protection. The team can lower the price during a live demo. |
| **Extension** | [Install the unpacked Chrome extension](extension#readme). |
| **X** | [Follow CashDiff](https://x.com/cashdiffapp) |

### How the demo works

1. Place an order through [CashDiff’s demo store link](https://demo.cashdiff.com/?aff=cashdiff&lang=en). Checkout requires no payment.
2. On the order confirmation page, select **Protect** (**Korumaya al** in Turkish) to send the order to CashDiff.
3. The price agent verifies the price on the product page and co-signs an on-chain policy using the verified price. If the submitted price differs by more than about 2%, the purchase is ineligible.
4. During a live demonstration, the CashDiff team lowers the price in the store’s admin panel.
5. The agent records the lower price on Solana as a signed attestation. A second observation must confirm that the price remains lower after the required interval of 24 hours, shortened to 20 seconds for the devnet demo.
6. The program verifies both attestations and pays the difference from the pool at the current TRY/USDC rate, up to 5 test USDC. The extension displays a notification and the dashboard links to the transaction in Solana Explorer.

## Building in public

- **Real store data, not a mockup.** Since Nov 14 the collector has read real product pages three times a day: **3,673 price reads of 96 products** at Vatan, MediaMarkt and Amazon (as of Nov 29). The drop numbers above come from the 22 December run on the 86-product Vatan and MediaMarkt basket ([`docs/DROP_ANALYSIS.md`](docs/DROP_ANALYSIS.md)).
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
    DW["Drop watcher<br/>(every 20 s)"]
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
- **Where the money comes from:** under the planned model, stores pay a commission on sales made through CashDiff links, and those commissions fund the pool, so protection is free for users. For the hackathon the affiliate network is simulated inside the demo store, and the agent pays each confirmed commission into the pool with `contribute`. The devnet pool was seeded with test USDC.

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
| [`web/`](web#readme) | Next.js site: landing page, dashboard, pool page |
| [`agent/`](agent#readme) | Price agent: collector, policy worker, drop watcher, rate keeper |
| [`supabase/`](supabase#readme) | Schema, migrations and Edge Functions |
| [`extension/`](extension#readme) | Chrome extension (Manifest V3) |
| [`mobile/`](mobile#readme) | Android app for Seeker (Expo, Mobile Wallet Adapter, CoinGecko data) |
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

- **Devnet and test USDC.** No real money moves. The test USDC mint is ours.
- **The affiliate network.** Commissions are simulated inside the demo store (pending, then confirmed or reversed). On real Turkish stores the extension runs in **shadow mode**: it records real purchases and prices, without affiliate links, so we can compare the commission we would have earned with what we would have paid out.
- **The purchase check proves the order exists, not who bought it.** On the demo store, a protection is accepted only when the order came through CashDiff's link and wasn't returned. But anyone who knows a demo order number can protect it with their own wallet, because the order page link isn't tied to the buyer. A one-time token in that link would fix it after the hackathon. Vatan and MediaMarkt have no sales feed, so their purchases stay self-declared.
- **One trusted price feed.** The agent is a single signer. Its attestations are on-chain and the program checks them, but you trust the agent's reads.
- **A shorter gap on devnet.** The real rule is 24 hours between the two attestations; the devnet pool uses 20 seconds so the demo fits on stage.

## Built with

- **[Solana](https://solana.com)**: the Anchor program holds the pool, the policies and the price attestations, and pays refunds in USDC (devnet).
- **[Supabase](https://supabase.com)**: Postgres with row-level security for purchases, prices, claims and commissions; email-code auth shared by the dashboard and the extension; Edge Functions for `create-policy` and the sign-in handoff.
- **[Firecrawl](https://firecrawl.dev)**: when a store blocks our crawler or renders its price with JavaScript, Firecrawl fetches the page and our own parser reads the price, so the read stays deterministic and attestable ([`agent/src/firecrawl.ts`](agent/src/firecrawl.ts)).
- **[Pollar](https://pollar.xyz)**: shoppers without a crypto wallet sign in with Google or email and get a Solana wallet for their refunds ([`web/app/app/PollarWallet.tsx`](web/app/app/PollarWallet.tsx)).
- **[ElevenLabs](https://elevenlabs.io)**: Agents — a voice agent with one read-only client tool explains a dashboard purchase's protection status ([`web/app/app/AskCashDiff.tsx`](web/app/app/AskCashDiff.tsx)).

## Team

- **Selim** ([@fylexcon](https://github.com/fylexcon)): Solana program and web app
- **Barış** ([@barisparlakk](https://github.com/barisparlakk)): agent, extension, demo store, data and pitch

Project account on X: [@cashdiffapp](https://x.com/cashdiffapp)
