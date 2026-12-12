# Ask CashDiff: a voice answer to "Why haven't I been paid yet?"

> Written Sat Nov 28. Owner: **Barış** (code in `web/`, Selim's folder, so Selim skims the PR). Replaces the spoken payout alert (#63).
> Sponsor track: ElevenLabs, "Best Solana app built with ElevenLabs". Integration path: **Agents** (a voice agent with a client tool). Check the exact path name in the submit form.

## The idea

On the dashboard, every protected purchase gets an **Ask** button. The shopper clicks it and asks out loud: "Why haven't I been paid yet?" The voice agent reads **that purchase's** status and answers:

- **No drop yet:** "The price hasn't gone below what you paid, so there's nothing to pay yet."
- **Confirming:** "We saw it at 1,999 TL at 14:05. We pay once we see the lower price again at least the policy's gap later, so the earliest payout is around 14:35, if the price stays down."
- **Paid:** "We paid you 3.95 USDC on Saturday."

It explains; it never acts. No tools to create policies, change wallets, claim or sign.

## Why it's small

The dashboard already has everything the agent needs. `useItems` in `web/app/[lang]/app/Dashboard.tsx` loads the shopper's own purchases (RLS) and reloads them every 10 s while a drop is being confirmed. Each `Item` (`web/lib/items.ts`) already carries:

| Field | Meaning |
|---|---|
| `status` | `pending`, `rejected`, `active`, `paid`, `expired`, `cancelled` |
| `drop` | set when `active` and the agent has an open attestation below the purchase price (the first sighting) |
| `drop.price`, `drop.seenAt` | the lower price and when it was seen |
| `drop.payableAt` | `seenAt + gap` (null when the gap couldn't be read from chain). Past it, the second check is due: the agent claims on its next read if the price held |
| `payout.amountUsdc` | micro-USDC, from a confirmed claim or the paid policy on chain |
| `purchasePrice`, `lowestPrice(item)`, `expiresAt`, `capUsdc` | for "how much" and "until when" |

So the client tool reads the **in-memory item** for the row the shopper clicked. There's no new data endpoint and no service key, and another shopper's purchase can't be reached: the browser only holds this shopper's rows, and the tool takes no arguments.

## Design

```
Row [Ask] ──click──▶ AskCashDiff (holds activeKey)
                        │ 1. POST /api/voice/session  (Authorization: Bearer <supabase access token>)
                        │      route: supabase.auth.getUser(token) → ElevenLabs GET /v1/convai/conversation/token
                        │ 2. startSession({ conversationToken, overrides: { agent: { language, firstMessage } } })
                        ▼
                  ElevenLabs agent ──calls──▶ client tool get_protection_status()
                                                   └─ reads itemsRef.current.find(key === activeKey)
```

### 1. The ElevenLabs agent (dashboard, not code)

- **Private agent** (authentication on), voice WebRTC.
- **Languages:** English default, Turkish added (adding a language switches the agent to the multilingual v2.5 model). **Security tab:** enable the *Language* and *First message* overrides (off by default).
- **Client tool** `get_protection_status`, no parameters, **"Wait for response" on** (`expects_response: true`). Without that, the agent assumes success and makes up an answer.
- **System prompt**, in short: you're CashDiff's support voice. Always call `get_protection_status` before answering about the order. Only state what the tool returns. Explain the rule: we pay when the lower price is seen twice, at least the gap apart; the payout time is the earliest, only if the price stays down, and reading and paying can take a few minutes more. Amounts are USDC on Solana devnet. If the tool fails, say you can't see it right now and point to the dashboard. Keep answers under 3 sentences.
- **Limits:** max duration 120 s (`max_duration_seconds`), a low daily limit (`call_limits.daily_limit`, e.g. 100), and a credit limit on the API key. That's our rate limit: `web/` has no store for one.
- **Privacy (KVKK):** shortest retention you can set (`privacy.retention_days`), audio saving off if the setting exists.

### 2. Session route: `web/app/api/voice/session/route.ts`

Read `web/node_modules/next/dist/docs/` first (`web/AGENTS.md`: this Next.js version differs from what you know).

- `POST`, needs `Authorization: Bearer <access_token>` from the dashboard's Supabase session.
- Verify with `createClient(NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY).auth.getUser(token)`. No user: 401.
- `GET https://api.elevenlabs.io/v1/convai/conversation/token?agent_id=$ELEVENLABS_AGENT_ID` with header `xi-api-key: $ELEVENLABS_API_KEY`, 8 s timeout. Return `{ token }`.
- No key or agent id set: 503 `{ code: "voice_off" }`, and the dashboard hides the Ask button (same pattern as the waitlist route).
- Return nothing else: no email, no user id.

### 3. Browser: `web/app/[lang]/app/AskCashDiff.tsx`

- `npm i @elevenlabs/react` (1.x: `ConversationProvider`, `useConversationControls`, `useConversationStatus`). Wrap only the signed-in dashboard part, so the landing page stays light.
- `activeKey` state in Dashboard. `Row` gets an `onAsk` prop and an **Ask / Sor** button, plus **End / Bitir** and a "listening" dot while that row is the active one. Hide it for `rejected` rows.
- `clientTools.get_protection_status` reads `itemsRef.current` (a ref that follows `items`), so a payout that lands mid-conversation is answered correctly.
- Tool output (JSON, nothing else):
  ```json
  { "product": "Aurora ANC", "state": "confirming",
    "paidTry": "2.499 TL", "lowestTry": "1.999 TL",
    "drop": { "priceTry": "1.999 TL", "seenAt": "…", "earliestPayoutAt": "…", "secondCheckDue": false },
    "payout": null, "expiresAt": "…", "now": "…" }
  ```
  `state` is `pending | rejected | no_drop | confirming | paid | expired | cancelled`. `payout` is `{ "usdc": "3.95", "paidAt": "…" }` only when `item.payout` exists. Format with the existing `formatTry` / `formatUsdc` in the dashboard language. **Never** include the URL, order ref, wallet address, tx signature, email or token. The Explorer receipt stays on screen, not in voice.
- `firstMessage` override: "Hi, ask me anything about your {product} order." / "Merhaba, {product} siparişinle ilgili ne sormak istersin?" `language` override: the dashboard `lang`.
- **End the session** when: End is clicked, Ask is clicked on another row, the row disappears, the language changes, the shopper signs out, or the component unmounts.
- **Failure:** microphone denied, route 401/503, or the SDK errors: show one short line under the row ("Voice isn't available right now") and leave the rest of the dashboard as it is.
- Copy in `web/app/[lang]/app/copy.ts` for both languages.

### 4. Docs

- `docs/INTERFACES.md` §14 *before* the code (done in this PR).
- `web/README.md`: the two env vars, and where the agent's prompt lives (paste it into `web/voice-agent.md` so it's in the repo).
- README "Built with": ElevenLabs, Agents path, `web/app/[lang]/app/AskCashDiff.tsx`.

## Open risks (check first, ~15 min)

1. **Deadline:** read the exact submit hour in the Dev3pack dashboard and set a go/no-go 3 h before it. If it's not merged by then, the track is dropped. It must never risk the main demo.
2. **Track path:** confirm in the submit form that a voice agent with a client tool counts ("Agents"), and which box to tick.
3. **Turkish voice quality:** try one Turkish answer in the ElevenLabs agent test window before building the Turkish copy. If it's bad, ship English only.
4. **Credits:** free/Creator plan minutes are enough for testing plus the recording? Check the agent minutes on the plan.

## Steps

1. [ ] Risks 1–4 above. (15 min)
2. [ ] Create the agent: prompt, client tool, languages, overrides, limits, retention. Test it in the ElevenLabs test window with a fake tool response. (45 min)
3. [ ] `ELEVENLABS_API_KEY`, `ELEVENLABS_AGENT_ID` in `web/.env.local` and Vercel (server-only, no `NEXT_PUBLIC_`); empty lines in `web/.env.example`. (10 min)
4. [ ] Session route + a test that a missing or bad token gets 401. (45 min)
5. [ ] `AskCashDiff.tsx`, Ask/End on the row, client tool, end-session rules, failure line, copy. Pure function `protectionStatus(item, lang)` in `web/lib/voice.ts` with `node --test` cases for each state. (2 h)
6. [ ] Check: signed out → 401; mic denied → dashboard works; no-drop, confirming, second-check-due and paid answers; switch row mid-call → old call ends; both languages. (30 min)
7. [ ] End to end on devnet (below), then PR. Selim skims. (30 min)

**Cut list, in order:** Turkish (English only), the first-message override, the listening dot. Never cut: the auth check on the route, the tool's output limits, the failure path.

## Demo

Insert of ~20 s into the existing wait segment: the policy is active, lower the demo-store price, wait for the first signed reading ("confirming" on the row), click **Ask**, say "Why haven't I been paid yet?", the agent explains the second check. Cut to the same row paid, ask again, the agent reads the amount; show the Explorer receipt on screen. The whole video stays under 3 minutes.

**Pitch line:** "Ask CashDiff why you haven't been paid, and it tells you, from the same data the contract pays on. It can explain, never move money."
