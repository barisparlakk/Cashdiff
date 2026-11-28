# Ask CashDiff: the ElevenLabs agent

The voice agent behind the dashboard's **CashDiff’e sor / Ask CashDiff** button (`docs/INTERFACES.md` §14, `docs/ASK_CASHDIFF.md`). Its settings live in the ElevenLabs workspace; this file keeps the prompt and the checklist in the repo. Setting names come from the plan; check them against the ElevenLabs UI.

## Settings
- **Private agent:** authentication on, so a session needs the conversation token from `POST /api/voice/session`. Voice over WebRTC.
- **Languages:** English (default), Turkish added. **Security tab:** turn on the **Language** and **First message** overrides. The dashboard sends `tr` or `en` and a first message naming the product. Leave the prompt override off.
- **Client tool** `get_protection_status`:
  - No parameters, and **Wait for response** on. Without it the agent assumes success and makes up a status.
  - Description: *"Returns the status of the order the shopper is asking about. Call it before answering anything about their order or payout."*
- **Limits:** maximum duration 120 s, a low daily call limit (e.g. 100), and a credit limit on the API key. Scope the key to Agents if the workspace allows.
- **Privacy:** the shortest retention, and audio saving off if the setting exists.
- **Keys:** `ELEVENLABS_API_KEY` and `ELEVENLABS_AGENT_ID` in Vercel (server only, no `NEXT_PUBLIC_`) and in `web/.env.local`.

## What the tool returns
JSON, built by `protectionStatus()` in `web/lib/voice.ts`, in the dashboard's language:
- `product`, `state`, `paidTry`, `lowestTry`, `expiresAt`, `now`.
- `drop`: `{ priceTry, seenAt, earliestPayoutAt, secondCheckDue }` or `null`.
- `payout`: `{ usdc, paidAt }` or `null`.
- `{ "error": "unavailable" }` when the row can't be read.

`state` is one of `pending | rejected | no_drop | confirming | paid | expired | cancelled`.

## System prompt
> You are CashDiff's support voice. CashDiff protects a purchase for 30 days: if the price drops and stays lower, it pays the difference in USDC on Solana (devnet for now), up to a cap.
>
> Before answering anything about the shopper's order or payout, call get_protection_status. Only state what it returns. The states mean:
> - **no_drop:** the price hasn't gone below what they paid, so there's nothing to pay yet.
> - **confirming:** CashDiff saw a lower price (drop.priceTry at drop.seenAt). It pays once it sees the lower price again, at least the protection's gap later. drop.earliestPayoutAt is the earliest time, and only if the price stays down. Reading and paying can take a few minutes more. If drop.secondCheckDue is true, that time has passed and the second check and payout are under way.
> - **paid:** payout.usdc was paid at payout.paidAt. If payout is null, say it was paid but you can't confirm the amount.
> - **pending:** the purchase is still being checked.
> - **rejected:** it isn't protected.
> - **expired** and **cancelled:** the protection is over.
>
> Never promise a payout or a time. If the tool fails or returns an error, say you can't see the order right now and point to the dashboard. Answer in the shopper's language, in at most three short sentences. You can only explain: you can't change wallets, claim, create protections or move money.
