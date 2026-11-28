# web

CashDiff's Next.js app (App Router, TypeScript), deployed on Vercel. Owner: Selim.

| Route | What |
|---|---|
| `/` | Front page for the hackathon: how it works (with the 24-hour rule), the demo video, try-it links, measured and live numbers, the business model, the program on Solana, the team and the waitlist. Values that arrive later (video, tester count) are in `app/home-config.ts` |
| `/app` | Devnet dashboard (TR/EN): email-code sign-in, the price-difference sum, protected purchases with price charts, payout wallet and test USDC balance. Payout history comes next in Phase 2 |
| `/pool` | The pool, read live from devnet: room for new protections, the exposure limit, the rules, policy counts, recent protections and Explorer links |
| `POST /api/waitlist` | Saves `{ email, consent }` to the Supabase `waitlist` table |
| `POST /api/voice/session` | Ask CashDiff (§14): checks the shopper's Supabase session (Bearer token) and returns `{ token }`, an ElevenLabs conversation token for the private agent. 503 `voice_off` when not configured; an extra guard allows 5 starts per shopper per 10 minutes (per server instance) |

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
| `ELEVENLABS_API_KEY`, `ELEVENLABS_AGENT_ID` | **server only** | Optional. The Ask CashDiff voice agent (below). Both set shows the button on the dashboard; either missing hides it. Never prefix them with `NEXT_PUBLIC_` |

The only secret in `web/` is the optional `ELEVENLABS_API_KEY`, read by `POST /api/voice/session` on the server. The Supabase service-role key stays with the agent.

On Vercel, set the Root Directory to `web` and add the same variables in Project Settings → Environment Variables.

## Ask CashDiff (ElevenLabs voice agent, `docs/INTERFACES.md` §14)

On the dashboard, a shopper clicks **CashDiff’e sor / Ask CashDiff** on one purchase and asks out loud, for example "Why haven't I been paid yet?". ElevenLabs track, path **Agents**. Plan: `docs/ASK_CASHDIFF.md`. Agent settings and prompt: [`voice-agent.md`](voice-agent.md).

- **The conversation:** `app/app/AskCashDiff.tsx` loads the ElevenLabs React SDK in the browser only. It gets a conversation token from `POST /api/voice/session`, sent with the shopper's Supabase session, and starts a WebRTC conversation with the `language` and `first message` overrides.
- **The tool `get_protection_status`:**
  - It takes no parameters. It answers from the row the shopper clicked, out of the list the dashboard already loaded and polls (their own data, under RLS), with `protectionStatus()` from `lib/voice.ts`.
  - Another shopper's purchase can't be reached: there's no ID parameter, and the browser only holds this shopper's rows.
  - The answer has no URL, order reference, wallet address, transaction, email or token.
- **It ends** on End, another row's button, the row disappearing, a language switch, sign-out or leaving the page. Rejected purchases have no button.
- **If something fails** (microphone refused, voice unavailable): one short line in the row, and the rest of the dashboard works as before.
- **Hidden** until `ELEVENLABS_API_KEY` and `ELEVENLABS_AGENT_ID` are set on the server.
