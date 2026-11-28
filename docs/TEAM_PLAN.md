# CashDiff — Team Plan & Schedule

> Companion to `docs/PRODUCT.md`.
> Hackathon: Dev3pack, Nov 27–29, 2026. Submission: **Sunday Nov 29**.
> Plan starts **Sat Nov 14**.

## Team & ownership

Split is based on proven experience, so each person owns the parts they've already shipped before.

### Selim — On-chain + Web app owner
Why: has already built and deployed a Rust/Anchor program on devnet (Trellis, 12 instructions, cooldowns, daily limits, M-of-N approvals) and wired a Next.js dashboard to it via the IDL with wallet connection and USDC deposits. That is almost exactly CashDiff's program + dashboard.

Owns:
- `program/` — Anchor program, tests, devnet deployment, IDL
- `web/` — Next.js app: landing + waitlist, dashboard, wallet connect, protected items, price charts, payout history, pool page
- On-chain USDC flows (devnet USDC mint, pool vault, payouts)

### Barış — AI agent + Data + Capture owner
Why: ML/LLM background (model fine-tuning, YOLO, RAG platform, AI-agent projects) plus full-stack experience. CashDiff's "brain" is the agent: extraction, drop detection, attestation. Product and pitch owner.

Owns:
- `agent/` — price collector, JSON-LD parsing + LLM fallback extraction, drop detector (24h rule, seller checks), attestation signer, claim trigger
- `supabase/` — schema, migrations, scheduled jobs
- `extension/` — Chrome extension (order detection on supported stores + demo store)
- `demo-store/` — Next.js store with admin price slider + mock affiliate network
- Data analysis: drop rates, shadow-mode revenue, pool-math slide
- Pitch deck, test-user recruiting, product decisions

### Shared
- Demo script, demo video, rehearsal
- Final README, architecture diagram, making the repo public
- Both build with Claude Code; shared `CLAUDE.md` + `docs/PRODUCT.md`

## Interfaces to agree on Day 1 (Sat Nov 14 – Sun Nov 15)

These block each other, so lock them first and write them in `docs/INTERFACES.md`.

1. **Account structs** (Selim proposes, Barış reviews): Pool, Policy, PriceAttestation fields and units.
2. **Price units:** integer minor units (kuruş) + currency; fixed TRY→USDC rate config for the hackathon.
3. **Product ID hash:** e.g. `sha256(normalized_url)`; same function in agent and program.
4. **Attestation format:** what the agent signs (product hash, price, timestamp) and how `claim()` verifies it.
5. **Agent key:** devnet keypair, public key stored in the Pool config; private key only in agent env.
6. **Supabase schema** (Barış proposes, Selim reviews): `products`, `price_observations`, `users`, `policies`, `claims`, `affiliate_events`.
7. **API between extension/web and backend:** create policy request/response, auth (Supabase Auth session shared with extension).
8. **Devnet USDC:** one test mint both sides use.

## Schedule

### Phase 1 — Foundations (Sat Nov 14 → Wed Nov 18)

| Day | Selim | Barış |
|---|---|---|
| **Sat 14** | Agree interfaces; scaffold `program/` with Anchor | Agree interfaces; pick ~100 products (`products.csv`), check robots.txt |
| **Sun 15** | Pool: `initialize_pool`, `deposit`, `withdraw` + tests | Supabase schema + migrations; collector v1 (JSON-LD) running on cron |
| **Mon 16** | `create_policy` with agent co-sign + exposure limit + tests | LLM fallback extraction; collector report (success rate per store); fix failing stores |
| **Tue 17** | `submit_attestation` + `claim` (24h rule, cap) + tests; deploy v0 to devnet, publish IDL | Demo store: products, checkout, admin price slider |
| **Wed 18** | `web/` scaffold: wallet connect (Phantom/Solflare), landing + waitlist | Extension prototype: detect order on demo store, send to backend |

**Checkpoint Wed 18 (evening):** collector has 3+ days of data · program v0 on devnet with passing tests · demo store live · extension detects a demo purchase.

### Phase 2 — End-to-end (Thu Nov 19 → Mon Nov 23)

| Day | Selim | Barış |
|---|---|---|
| **Thu 19** | Dashboard: protected items list + price charts (from Supabase) | Agent: drop detector + attestation signing using the IDL |
| **Fri 20** | Dashboard: payout history, claim status, tx links to Solana Explorer (devnet) | Agent: submit attestations + trigger `claim()` on devnet |
| **Sat 21** | Pool page: reserves, exposure, payouts, drop-rate stats | Mock affiliate network in demo store (pending → confirmed / reversed webhooks) |
| **Sun 22** | Wire confirmed commissions → pool deposit (devnet USDC). *Moved to Barış's agent on Nov 26 (#44, INTERFACES §12)* | Extension: 1–2 real Turkish stores (shadow mode), "Protect this purchase" button |
| **Mon 23** | **Together:** full flow — demo purchase → policy → slider drop → attestations → payout → notification | **Together** |

**Checkpoint Mon 23:** the demo script works end to end, twice in a row, without manual fixes.

### Phase 3 — Polish & proof (Tue Nov 24 → Thu Nov 26)

| Day | Selim | Barış |
|---|---|---|
| **Tue 24** | Edge cases: expiry, double claims, exposure limit, expired policies; more tests | Onboard 15–20 student testers; waitlist push; fix capture bugs |
| **Wed 25** | UI polish (brand: navy/yellow/white/black, Outfit Bold, cashdıff wordmark); Turkish UI copy | Data analysis: drop rates (historical data), shadow-mode revenue vs payouts; pool-math slide |
| **Thu 26** | README, architecture diagram, program ID + IDL in docs | Pitch deck v1; demo script; **feature freeze tonight** |

**Checkpoint Thu 26:** feature freeze · testers' numbers collected · deck v1 done.

### Hackathon (Fri Nov 27 → Sun Nov 29)

| Day | Selim | Barış |
|---|---|---|
| **Fri 27** | Bug fixes only; deployment check (Vercel, devnet) | Deck v2 with real tester numbers; rehearse pitch |
| **Sat 28** | **Together:** record demo video; dry-run the live demo | **Together** |
| **Sun 29** | Make repo public, final README | Submit; final numbers in deck |

## Stretch goals (only if ahead of schedule)

- ElevenLabs "Ask CashDiff" voice agent (Barış, `docs/ASK_CASHDIFF.md`)
- Small mainnet layer: 5–10 real payouts of $2–5 (Selim on-chain, Barış picks testers)
- Expo app (Selim, only if the hackathon requires mobile)

## Working rules

- **Separate folders, separate branches**; merge to `main` via PR, the other person skims it.
- **Daily 10-min sync** (evening): what's done, what's blocked, any interface changes.
- Interface changes go in `docs/INTERFACES.md` first, then code.
- Secrets only in `.env` (gitignored), `.env.example` committed. Agent key never in the repo.
- **Never add AI attribution** (Co-Authored-By, "Generated with Claude Code") to commits, PRs or files.
- If a phase checkpoint slips, cut scope from Phase 3 (real stores, pool page), never from the demo path.

## Critical path

`interfaces → program v0 + IDL (Selim, Tue 17) → agent attestations/claims (Barış, Thu–Fri) → end-to-end (Mon 23)`

The IDL is the main handoff: if `program/` slips, Barış's attestation work is blocked. Selim should publish an early IDL draft by Mon 16 even before tests are complete.
