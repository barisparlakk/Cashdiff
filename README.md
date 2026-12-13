# CashDiff

**Price dropped? Get the diff.** You buy something; if its price drops within 30 days, CashDiff pays you the difference in USDC on Solana, up to a cap. No forms and no claims to file: a price agent watches the product, and an on-chain program pays out when the drop holds.

Public beta on Solana devnet with test USDC. Won Best App Overall on Solana at Dev3pack (Nov 2026).

**Follow the project on X: [@cashdiffapp](https://x.com/cashdiffapp)** · Website: [cashdiff.com](https://www.cashdiff.com)

> **New: CashDiff for Seeker (Android), built from Dec 6 for the Long Tail Seeker Mobile Apps track.** Share a purchase from a store app, get the refund in your Seeker wallet, and see what it's really worth with CoinGecko data. No current APK is published yet: build from source via [`mobile/README.md`](mobile#readme) (which also covers what we built since Dec 1 and how we use CoinGecko and Solana Mobile); packaged builds will appear on [GitHub Releases](https://github.com/barisparlakk/Cashdiff/releases).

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
| **Demo store** | [Open the demo store through CashDiff](https://demo.cashdiff.com/?aff=cashdiff&lang=en) so the order qualifies for protection. The team can lower the price during a live demo. |
| **Extension** | [`extension/`](extension#readme): load it unpacked in Chrome |
| **X / Twitter** | [@cashdiffapp](https://x.com/cashdiffapp): the project's account |

### How the demo works

1. **Buy** a product through [CashDiff’s demo store link](https://demo.cashdiff.com/?aff=cashdiff&lang=en). The demo checkout takes no payment.
2. On the order confirmation page, the CashDiff extension shows a **Korumaya al** (protect) card. One click sends the order to CashDiff.
3. The **price agent** reads the product page itself, checks the price matches, and co-signs a **policy** on-chain. The policy uses the agent's price, not the user's.
4. In the store's admin, the **price slider** drops the price.
5. The agent sees the lower price and records it on-chain as a signed **attestation**. A drop only counts once a second attestation, at least the policy's gap later, still shows it (24 hours in the real rule, 20 seconds on devnet for the demo).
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
