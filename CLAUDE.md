# CashDiff

Automatic price-drop refunds, paid in USDC on Solana (devnet for the hackathon). If a price drops within 30 days of purchase, CashDiff pays the difference, up to a cap.

Read these before starting work:
- `docs/PRODUCT.md`: product brief (flow, architecture, risk rules, business model, brand)
- `docs/TEAM_PLAN.md`: schedule, ownership, checkpoints, critical path
- `docs/INTERFACES.md`: shared contracts between folders (account structs, units, hashes, attestation format, API). Once it exists, this file wins over anything else.

## Ownership

| Folder | Owner | What |
|---|---|---|
| `program/` | Selim | Anchor program, tests, devnet deploy, IDL |
| `web/` | Selim | Next.js app on Vercel (landing, dashboard, pool page) |
| `agent/` | Barış | Price collector, JSON-LD + LLM fallback, drop detector, attester |
| `supabase/` | Barış | Schema, migrations, scheduled jobs |
| `extension/` | Barış | Chrome extension (MV3) |
| `demo-store/` | Barış | Demo store, admin price slider, mock affiliate network |
| `docs/` | Shared | |

Work in your own folder. Don't change the other person's folder unless asked. If a change crosses folders, update `docs/INTERFACES.md` first, then the code.

## Conventions

- **Never add AI attribution.** No `Co-Authored-By: Claude`, no "Generated with Claude Code", and no mention of Claude in commits, PRs or files.
- Use a separate branch per person or feature. Merge to `main` through a PR, and the other person skims it.
- Secrets go only in `.env` (gitignored), with `.env.example` committed. The agent signing key is never committed.
- Store prices as integer minor units (kuruş) plus a currency. The TRY→USDC rate is live: the agent posts the market rate to the pool, and payouts use the rate at claim time (`docs/INTERFACES.md` §11).
- Product ID: `sha256(normalized_url)`, using the same function in the agent and the program.
- Privacy (KVKK): store only product, price, date and wallet address. No names or addresses, and no browsing history.
- The extension asks for host permissions only for supported stores and the demo store. Affiliate links are added only when the user clicks.
- Crawling stays polite: respect robots.txt, add 2–5s delays, log failures, and never crash the run.
- The repo stays private during development and goes public before submission.
- Keep code simple and readable. Each folder gets a short README.
- If the schedule slips, cut Phase 3 scope, never the demo path.
