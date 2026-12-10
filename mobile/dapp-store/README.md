# dApp Store listing

Everything the [Solana dApp Store Publisher Portal](https://publish.solanamobile.com) asks for when we add CashDiff. The rules come from Solana Mobile's docs: [Listing Page Guidelines](https://docs.solanamobile.com/dapp-store/listing-page-guidelines) and [Submit a New App](https://docs.solanamobile.com/dapp-store/submit-new-app), read on Dec 9, 2026.

## Status

| Item                      | Rule                                             | Status                                                                |
| ------------------------- | ------------------------------------------------ | --------------------------------------------------------------------- |
| App icon                  | 512×512, background color, no transparency       | **Done:** [`icon-512.png`](icon-512.png), the app's own launcher icon |
| Banner                    | 1200×600                                         | **Done:** [`banner-1200x600.png`](banner-1200x600.png)                |
| Previews                  | 4–8, all the same size, 9:16 or 16:9, ≤3 MB each | **Waiting** on real phone screenshots from the device test (#107)     |
| App name                  | ≤25 characters                                   | **Done** (below)                                                      |
| Short description         | ≤50 characters                                   | **Done** (below)                                                      |
| Long description          | no limit given                                   | **Done** (below)                                                      |
| What's New                | per release                                      | **Done** (below)                                                      |
| Release APK               | signed with the release key, `arm64-v8a`         | EAS preview build exists; the release build is still to make          |
| Website                   | public, about the app or us                      | **Done:** https://www.cashdiff.com                                    |
| Terms of service          | its own public HTTPS page                        | **Done:** https://www.cashdiff.com/terms                              |
| Privacy policy            | its own public HTTPS page                        | **Done:** https://www.cashdiff.com/privacy                            |
| Support and contact email | —                                                | To fill in on the portal                                              |

Broken terms or privacy links are one of the two common rejection reasons the docs list, so both pages must be live before we submit.

## Images

- **Icon:** [`icon-512.png`](icon-512.png) is `assets/images/icon.png` scaled down, so the store and the launcher show the same mark.
- **Banner:** [`banner.html`](banner.html) renders to [`banner-1200x600.png`](banner-1200x600.png). The store draws its back button over the top-left corner and the app icon over the bottom-left, so the text sits right of centre.
- **Previews:** every one has to be the same size, so each raw phone screenshot goes through [`preview-frame.html`](preview-frame.html) (1080×1920, 9:16) with a caption on top. Use real captures of the app only, never mock-ups.

```bash
./render.sh                                          # the banner
./render.sh ~/Desktop/refunds.png "What your refund is really worth"   # one preview → previews/refunds.png
```

`render.sh` uses headless Chrome and the bundled Outfit Bold, so it needs no network.

**Suggested previews, in this order** (the first one sets the size for the rest):

1. Share from a store app → CashDiff: "Share a purchase. We watch the price."
2. Purchases with a Protected product: "Protected for 30 days"
3. Product, price in lira and in dollars: "Did the price drop, or the lira?"
4. Refunds with the "worth" card: "What your refund is really worth"
5. Settings, wallet signed in: "Refunds go straight to your Seeker wallet"
6. The push notification (optional): "A push the moment it's paid"

## Text

**Package name:** `com.cashdiff.app` (must match the APK exactly, and can't change later)

**App name** (8 / 25): `CashDiff`

**Short description** (36 / 50):

> Price dropped? Get the diff in USDC.

**Long description:**

> You bought it, then the price dropped. CashDiff pays you the difference, in USDC, straight to your Seeker wallet.
>
> Share a purchase from your store app to CashDiff, confirm what you paid, and that's it. For 30 days our price agent reads the store's own product page. If the price drops and stays down, a Solana program pays the difference from a shared pool, up to a cap. No forms, no receipts, no claims to file. You get a push the moment it's paid.
>
> CashDiff also shows what your money is really worth while the lira keeps moving, even before you sign in:
> • Every product's price in lira and in dollars, so you can see whether the price dropped or the lira did.
> • Every refund in lira on the day it was paid, next to the same USDC in lira today.
> Exchange rates: data by CoinGecko.
>
> Your wallet is your account: sign in with Sign In With Solana, no email and no password. Signing is free and needs no SOL. Seeker Genesis Token holders get a Seeker badge.
>
> Supported stores: Vatan and MediaMarkt, plus our demo store. More are coming.
>
> CashDiff currently runs on Solana devnet with test USDC. For each purchase we keep the product, the price, the date, your wallet address and a one-way hash of the order number. If you turn on notifications, we also keep your phone's notification token. No names, no home addresses, no browsing history.

**What's New** (1.0.0):

> The first release of CashDiff for Seeker: share a purchase to protect it, link your wallet with Sign In With Solana, get a push when a refund is paid, and see every price and refund in lira and in dollars.

## Before submitting

- Terms and privacy pages are live on cashdiff.com (`web/`, Selim's folder).
- A release APK signed by EAS with the same key as the preview build, so `/.well-known/assetlinks.json` stays valid.
- 4–8 framed previews in `previews/`.
- A new Solana wallet with a little SOL, used only as the publisher wallet. Losing it means we can't publish updates.
- Publisher KYC done in the portal.
