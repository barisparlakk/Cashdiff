# extension/

CashDiff Chrome extension (Manifest V3), **prototype**. On a supported store's order confirmation page it shows a "Korumaya al" (protect) card. On click it sends the order to `create-policy` and shows the request status. The popup handles sign-in (email code), the payout wallet, and recent requests.

Contracts: `docs/INTERFACES.md` §5 (create-policy), §7 (auth).

## Load it in Chrome

1. `chrome://extensions` → turn on **Developer mode** (top right).
2. **Load unpacked** → choose this `extension/` folder.
3. Pin the CashDiff icon, click it, sign in with your email (a one-time code arrives by email; 8 digits with our Supabase settings), and save your Solana wallet address.
4. Buy something on https://cashdiff-demo-store.vercel.app. On the confirmation page, click **Korumaya al**.

After editing files, click the reload ↻ icon on the extension's card in `chrome://extensions`, then reload the store tab.

## Files

| File | What |
|---|---|
| `manifest.json` | Content script only on `/orders/*` of the demo store (and `localhost:3001` for local dev). Host permission only for our Supabase project. No other sites, no browsing history |
| `lib/order.js` | Reads the order from `data-cashdiff-*` attributes or schema.org `Order` JSON-LD. Only order no, product URL, price, currency and time |
| `content.js` | The card (shadow DOM). Sends nothing until the user clicks |
| `background.js` | Service worker. Holds the session and calls the backend for the content script, so the page never sees tokens |
| `popup.*` | Sign-in, wallet, recent requests |
| `lib/api.js` | Supabase Auth + REST + Edge Function client (plain `fetch`, no build step) |
| `lib/wallet.js` | Solana address check (base58, 32 bytes) |
| `config.js` | Supabase URL and **anon** key (public values; RLS protects data). Never the service key |

## Test

```bash
cd extension
npm test   # node --test: order parsing, wallet check, API client against a fake Supabase
```

## Not yet

- Real stores (shadow mode for Hepsiburada and Trendyol): Sun Nov 22.
- Affiliate links (only on an explicit click, never automatic).
- Session handoff from the web app (§7).
