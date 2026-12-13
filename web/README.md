# web

CashDiff's Next.js app (App Router, TypeScript), deployed on Vercel. Owner: Selim.

| Route | What |
|---|---|
| `/` | Front page for the hackathon: how it works (with the 24-hour rule), the demo video, try-it links, measured and live numbers, the business model, the program on Solana, the team and the waitlist. Values that arrive later (video, tester count) are in `app/home-config.ts` |
| `/app` | Devnet dashboard (TR/EN): email-code sign-in, the price-difference sum, protected purchases with price charts, payout wallet and test USDC balance. Payout history comes next in Phase 2 |
| `/pool` | The pool, read from devnet and rebuilt at most once a minute: room for new protections, the exposure limit, the rules, policy counts, recent protections and Explorer links |
| `POST /api/waitlist` | Saves `{ email, consent }` to the Supabase `waitlist` table |
| `POST /api/voice/session` | Checks the shopper's Supabase access token and returns a private ElevenLabs conversation token |

Pages are static, built once per language under `app/[lang]` (`/tr/...`, `/en/...`). The rewrites in `next.config.ts` keep the URLs language-free: they serve `/pool` from `/en/pool` when the `lang` cookie says `en` (with no cookie, when the browser asks for English first) and from `/tr/pool` otherwise. So page views run no server function. `/` and `/pool` revalidate every 60 s for the live pool numbers. Don't read `cookies()` or `headers()` in a page or layout: it makes every page server-rendered on every request again.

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
| `NEXT_PUBLIC_POLLAR_API_KEY` | browser | Optional. Pollar's publishable `pub_testnet_…` key (`docs/INTERFACES.md` §13). Set, the dashboard offers a Google/email wallet for payouts next to Phantom/Solflare; unset, it doesn't. Pollar only works on the origins listed in its app (production hosts and `http://localhost:3000`) |
| `ELEVENLABS_API_KEY`, `ELEVENLABS_AGENT_ID` | server only | Optional. Enable Ask / Sor on signed-in purchases. Keep both out of browser variables and committed files; without either, voice stays hidden and the session route returns 503 |

The service-role key stays with the agent. Ask CashDiff uses the purchases the dashboard already loaded, with one read-only client tool. The agent setup checklist and full prompt live in [`voice-agent.md`](voice-agent.md).

On Vercel, set the Root Directory to `web` and add the same variables in Project Settings → Environment Variables.
Set both ElevenLabs variables there as server-only values as well as in your uncommitted `.env.local` for local testing.
