# demo-store/

**Live: https://demo.cashdiff.com** (also https://cashdiff-demo-store.vercel.app) (admin password: in the team password manager, not in the repo).

A store we control, for the live demo: six products, a checkout with no payment, order confirmation pages, and an admin **price slider** to drop a price on stage. Turkish UI, clearly marked as a demo (it never asks for payment details).

## Run

```bash
cd demo-store
cp .env.example .env.local   # set ADMIN_PASSWORD
npm install
npm run dev                  # http://localhost:3001
```

Without Supabase settings, data lives in `.data/store.json`. Delete that file to start over.

## Pages

| Path | What |
|---|---|
| `/` | Catalog. Arriving with `?aff=cashdiff` sets a 30-day `aff` cookie and the tag is carried through to checkout and saved on the order (see below) |
| `/products/<slug>` | Product page with schema.org `Product`/`Offer` JSON-LD, the same shape real stores use, so `agent/` reads it with its normal parser |
| `/orders/<order_no>` | Confirmation page with schema.org `Order` JSON-LD and `data-cashdiff-*` attributes (order no, product URL, price in kuruş). **This is what the extension detects** |
| `/admin` | Price slider (10 TL steps, 30–120% of the starting price), reset all prices, mark orders returned, see and confirm commissions. Password: `ADMIN_PASSWORD` |
| `/robots.txt` | Allows everything except `/admin` and `/api/` |

Prices are integer kuruş (`docs/INTERFACES.md` §1). Checkout always uses the price from the database, never one sent by the browser.

## Mock affiliate network

Stands in for a real network such as Admitad (`lib/affiliate.ts`, rules in `lib/commission.ts`):

- An order that came through a CashDiff link (`?aff=cashdiff`, or the cookie it set) is a **sale**: the network records a 4% commission as `sale_pending`.
- If the order is marked returned while pending, the commission is `reversed` (undoing the return makes it pending again).
- Once the store's return window has passed, a pending commission is `confirmed`. Confirmed is final. The window is `AFFILIATE_RETURN_WINDOW_SECS` (default 120 s for the demo; real stores use 14 days). The check runs whenever an order changes or `/admin` is opened, and **Onayla** in the admin confirms one right away.
- Every status change is reported to CashDiff as a new row in Supabase `affiliate_events` (an append-only log; the latest row is the current status), keyed by `order_ref_hash = sha256("demo:" + order no)`, the same hash the extension and the policy use. In real life that's the network's webhook; here the demo store writes the row directly.

Confirmed commissions are what funds the pool (`contribute`, `docs/INTERFACES.md` §3).

## Deploy (Vercel)

1. New Vercel project from this repo with **Root Directory** `demo-store`.
2. Apply `supabase/migrations/20261115000000_demo_store.sql` in the Supabase SQL editor.
3. Environment variables (Production + Preview): `ADMIN_PASSWORD`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`. All server-only. Mark the last two as **Sensitive**.
4. Set `DEMO_STORE_HOST=<the deployment's host>` in `agent/.env` so the agent treats it as the demo store.

Products seed themselves on first visit. Product photos are AI-generated (fictional products, no real brands) and live in `public/products/{slug}.jpg`; a product without one shows its emoji.

## Coming next

- For the demo, the agent polls demo products often, and the pool's attestation gap is lowered (§4).

## Language

TR/EN switch in the header (`lang` cookie; first visit follows the browser language, else Turkish). Copy is in `lib/i18n-copy.ts`, including English names for the seed products. Only visible text changes: the product and Order JSON-LD and the `data-cashdiff-*` attributes stay Turkish and identical in both languages, since the agent and the extension read them.
