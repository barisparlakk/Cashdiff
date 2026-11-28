# web

CashDiff's Next.js app (App Router, TypeScript), deployed on Vercel. Owner: Selim.

| Route | What |
|---|---|
| `/` | Front page for the hackathon: how it works (with the 24-hour rule), the demo video, try-it links, measured and live numbers, the business model, the program on Solana, the team and the waitlist. Values that arrive later (video, tester count) are in `app/home-config.ts` |
| `/app` | Devnet dashboard (TR/EN): email-code sign-in, the price-difference sum, protected purchases with price charts, payout wallet and test USDC balance. Payout history comes next in Phase 2 |
| `/pool` | The pool, read live from devnet: room for new protections, the exposure limit, the rules, policy counts, recent protections and Explorer links |
| `POST /api/waitlist` | Saves `{ email, consent }` to the Supabase `waitlist` table |
| `POST /api/ask/session` | "Ask CashDiff": checks the shopper's Supabase session (Bearer token), allows 5 starts per shopper per 10 minutes (per server instance, best effort), and returns a short-lived ElevenLabs signed URL for the private agent. 503 when not configured |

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
| `ELEVENLABS_API_KEY`, `ELEVENLABS_AGENT_ID` | **server only** | Optional. The "Ask CashDiff" voice agent (below). Both set shows the button on the dashboard; either missing hides it. Never prefix them with `NEXT_PUBLIC_` |

The only secret in `web/` is the optional `ELEVENLABS_API_KEY`, read by `POST /api/ask/session` on the server. The Supabase service-role key stays with the agent.

On Vercel, set the Root Directory to `web` and add the same variables in Project Settings → Environment Variables.


## Ask CashDiff (ElevenLabs voice agent, issue #64)

On the dashboard, a shopper clicks **CashDiff’e sor / Ask CashDiff** on one protection and talks to a voice agent about it: why it hasn't paid yet, whether it has, and how much. Track: ElevenLabs, path **Deploy Agents**.

- **How it fits together:**
  - `app/app/AskPanel.tsx` loads the ElevenLabs React SDK in the browser only.
  - It gets a signed URL from `POST /api/ask/session` with the shopper's own Supabase session, then starts a WebSocket conversation in the dashboard's language (`overrides.agent.language`).
- **The tool `get_protection_status`:** a client tool with no parameters, bound to the row the shopper picked.
  - Each call re-reads the shopper's own data under their session (RLS) and answers with `protectionStatus()` (`lib/ask.ts`): status, prices in TL, a confirmed payout in USDC, and minutes until the earliest second check.
  - No emails, wallet addresses, transaction or order references, or account IDs.
  - Another shopper's protection can't be reached by construction: there's no ID parameter, and RLS limits the data.
- **When it ends:** **End**, signing out, opening another row, or switching language.
- **Without a microphone, or if voice fails:** the panel says so and the rest of the dashboard works as before.
- **Not tested yet:** a real conversation. That needs the ElevenLabs agent below.

### Setting up the agent (in the ElevenLabs workspace)

Setting names below are from the plan and the SDK, not checked in the ElevenLabs UI yet; adjust to what it shows.

1. **Create a private agent.** Turn on authentication (signed URLs only), so the public can't start it with just the agent ID.
2. **Languages:** English as the default, Turkish as an additional language. Enable only the **language** override (the dashboard sends `tr` or `en`), not the prompt or first-message override.
3. **Client tool** `get_protection_status`: no parameters, "wait for response" on. Description: *"Returns the status of the protection the shopper is asking about. Call it before answering any question about their order or payout."*
4. **Maximum conversation duration:** about 2 minutes. Set a credit limit on the API key, and scope the key to Agents if the workspace allows it.
5. **System prompt** (starting point):

   > You are CashDiff's assistant. CashDiff protects a purchase for 30 days: if the price drops and stays lower, CashDiff pays the difference in USDC on Solana (devnet for now), up to a cap. Before answering anything about the shopper's order or payout, call get_protection_status, and base every order-specific statement on its answer. Explain the status in plain words: "protected_no_drop" means no lower price has been recorded yet; "waiting_for_second_check" means one lower price was recorded and CashDiff pays only if a second check, at the earliest after second_check_earliest_in_minutes, still finds the price below what they paid; "second_check_due" means that time has passed and the payout is being checked and settled; "paid" means payout_usdc was paid; "paid_amount_unconfirmed" means it was paid but you can't confirm the amount; "checking_purchase", "not_protected", "expired" and "cancelled" mean what they say. Never promise a payout or a time: the second check only pays if the price stays low, and checks and settlement can take longer. If the tool fails or returns "unavailable", say you can't check right now and point to the dashboard. Keep answers short, two or three sentences, and answer in the shopper's language.

6. **Keys:** put `ELEVENLABS_API_KEY` and `ELEVENLABS_AGENT_ID` in Vercel (Production) and in `web/.env.local` for local tests.
