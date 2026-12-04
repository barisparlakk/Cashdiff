# extension/

CashDiff Chrome extension (Manifest V3), **prototype**. On the demo store's order confirmation page it shows a "Korumaya al" (protect) card. On click it sends the order to `create-policy` and shows the request status. The popup handles sign-in (email code), the payout wallet, recent requests, and **shadow mode** on real stores.

Contracts: `docs/INTERFACES.md` §5 (create-policy), §7 (auth), §10 (shadow mode).

## Load it in Chrome

1. `chrome://extensions` → turn on **Developer mode** (top right).
2. **Load unpacked** → choose this `extension/` folder.
3. Pin the CashDiff icon, click it, sign in with your email (a one-time code arrives by email; 8 digits with our Supabase settings), and save your Solana wallet address.
4. Buy something on https://demo.cashdiff.com. On the confirmation page, click **Korumaya al**.

**Shadow mode (testers):** after buying something on Vatan, MediaMarkt or Hepsiburada, open the product page, click the CashDiff icon, check the date and click **Aldım, kaydet**. This only records the purchase (product, page price, category, date) for our measurements. It doesn't protect it or pay anything.

**Payout notification:** while you're signed in, the extension checks for new payouts every 30 seconds. When one lands it shows a Chrome notification ("💸 1,85 USDC ödendi · Wave Mini … fiyatı 89,00 TL düştü") and puts a yellow **$** on the icon until you open the popup. Clicking the notification opens the dashboard; **İşlemi gör** opens the transaction on Solana Explorer. Payouts made before you signed in aren't replayed. The popup marks paid protections as **Ödendi · 1,85 USDC**.

**Save it (Biriktir):** the notification's footer shows the refund in lira, "₺94,37 geri aldın · Biriktir →", and a **Biriktir →** button opens `https://www.cashdiff.com/app/save?amount=94` (docs/INTERFACES.md §15). The popup shows the same line under the total, plus a **Biriktir →** link on each payout. Lira is the paid USDC × the latest rate the agent posted to the pool (`fx_rates`, `posted = true`), rounded like the dashboard. Without a rate, the line and the button are hidden.

**Sign in once with cashdiff.com:** if you're signed in on the dashboard (cashdiff.com/app) and not in the extension, opening the dashboard signs the extension in, and the other way round. Each side keeps its own session; they pass a one-time code (INTERFACES §7). If both are signed in, nothing changes, and signing out stays per side. The manifest's `key` pins the extension ID to `fgcghgehofjnobgkfmnnjbjficmfgkmd` for every unpacked install, which is the ID the dashboard talks to. **After this change, reload the extension once and sign in again**: Chrome treats it as a new ID, so the old sign-in isn't carried over.

**Language:** the TR / EN switch in the popup header is saved in `chrome.storage.local` and also applies to the order-page card, even while it's open. Before anyone picks, the card follows the store page's language and the popup follows the browser's (else Turkish).

After editing files, click the reload ↻ icon on the extension's card in `chrome://extensions`, then reload the store tab.

## Files

| File | What |
|---|---|
| `manifest.json` | Content script only on `/orders/*` of the demo store (and `localhost:3001` for local dev). Host permission only for our Supabase project. `activeTab` + `scripting` let the popup read the open tab **only when the user clicks the icon**; no access to real stores otherwise, no browsing history |
| `lib/product.js` | Shadow mode: reads the product from the open tab's JSON-LD (single TRY offer, category, seller). Skips variants and review products; rejects JSON-LD left over from client-side navigation |
| `lib/order.js` | Reads the order from `data-cashdiff-*` attributes or schema.org `Order` JSON-LD. Only order no, product URL, price, currency and time |
| `content.js` | The card (shadow DOM): order price, "Korumaya al" button and a sent → price check → protected tracker. Sends nothing until the user clicks |
| `lib/i18n.js` | Popup and card text in Turkish and English, the language rule and price formatting |
| `fonts/` | Outfit Bold (SIL OFL, `fonts/OFL.txt`), the brand font for the wordmark and headings. Bundled, so no outside requests; the card loads it through `web_accessible_resources` on the demo store only |
| `background.js` | Service worker. Holds the session and calls the backend for the content script, so the page never sees tokens. Checks for new payouts every 30 s (`alarms`) and shows them (`notifications`) |
| `lib/handoff.js` | Sign in once: answers cashdiff.com's `cashdiff/status`, `cashdiff/sign-in-code` and `cashdiff/sign-in` messages (only from our site; never replaces a signed-in account) |
| `lib/payouts.js` | Which payouts are new since the last check, the notification text, and the refund in lira for the "Save it" link |
| `popup.*` | Signed out: pitch and email-code sign-in. Signed in, like a wallet app: account header (email, short wallet address, click to copy), and three tabs. **Korumalar** (total refunded, quick links to the demo store, dashboard and pool, shadow mode, protections), **Ödemeler** (payouts with explorer links), **Ayarlar** (payout wallet, language, sign out) |
| `lib/api.js` | Supabase Auth + REST + Edge Function client (plain `fetch`, no build step) |
| `lib/wallet.js` | Solana address check (base58, 32 bytes) |
| `config.js` | Supabase URL and **anon** key (public values; RLS protects data). Never the service key |

## Test

```bash
cd extension
npm test   # node --test: order parsing, product page reader (Hepsiburada, MediaMarkt, Vatan fixtures), wallet check, API client against a fake Supabase
```

## Not yet

- Detecting real stores' order confirmation pages (we can't see one without a real purchase), so shadow mode is a click on the product page instead.
- Trendyol: its bot check stopped us from even verifying the page reader.
- Affiliate links (only on an explicit click, never automatic).
- Session handoff from the web app (§7).
