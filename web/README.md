# web

CashDiff's Next.js app (App Router, TypeScript), deployed on Vercel. Owner: Selim.

| Route | What |
|---|---|
| `/` | Landing page with the waitlist form |
| `/app` | Devnet dashboard (TR/EN): email-code sign-in, the price-difference sum, protected purchases with price charts, payout wallet and test USDC balance. Payout history comes next in Phase 2 |
| `/pool` | The pool, read live from devnet: room for new protections, the exposure limit, the rules, policy counts, recent protections and Explorer links |
| `POST /api/waitlist` | Saves `{ email, consent }` to the Supabase `waitlist` table |

## Run

```bash
cp .env.example .env.local   # fill in the values
npm install
npm run dev
```

Without the Supabase variables the site still runs, and the waitlist answers "not open yet".

## Environment

| Variable | Where | What |
|---|---|---|
| `NEXT_PUBLIC_SOLANA_RPC` | browser | Devnet RPC URL (defaults to the public devnet endpoint) |
| `NEXT_PUBLIC_PROGRAM_ID` | browser | CashDiff program ID (`docs/INTERFACES.md` §8) |
| `NEXT_PUBLIC_USDC_MINT` | browser | Test USDC mint (`docs/INTERFACES.md` §8) |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | browser | Supabase project URL and anon key. The waitlist route uses them; RLS lets the anon key insert into `waitlist` and nothing else |

No secret keys are used in `web/`: the service-role key stays with the agent.

On Vercel, set the Root Directory to `web` and add the same variables in Project Settings → Environment Variables.
