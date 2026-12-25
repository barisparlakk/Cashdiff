# CashDiff for Seeker (Android)

This is the native Android app for CashDiff. It's built for the Long Tail hackathon (Seeker Mobile Apps track, CoinGecko × Superteam), starting 6 Dec 2026.

- Plan and split: issue #107.
- Contracts: `docs/INTERFACES.md` §15.

It started from the official Solana Mobile template `expo-kit-minimal` (`npx solana-mobile@latest create`). The template brings Expo, React Native, Solana Kit, and Seeker Connect with Mobile Wallet Adapter.

**Turkish shoppers buy inside store apps on their phones.** You share the purchase from the store app to CashDiff. If the price drops within 30 days, the difference lands in your Seeker wallet as USDC, and you get a push. CoinGecko data shows what the refund and your purchases are really worth while the lira keeps falling.

## Try the Android demo

Install [the latest APK from GitHub Releases](https://github.com/barisparlakk/Cashdiff/releases/latest), or build from source following [Run it on an emulator](#run-it-on-an-emulator): with the phone connected over USB, `npm run android` installs on it instead of the emulator. This demo uses test USDC on Solana devnet.

1. On the **Purchases** (Alışverişler) tab, tap **Buy from the demo store** (Demo mağazadan al) and complete a simulated order. No real payment is needed.
2. On the order confirmation page, tap **Protect it in the CashDiff app** (CashDiff uygulamasında koru). Check the product, paid price and order number in CashDiff.
3. Tap **Protect** (Koru). If prompted, sign in with a compatible Solana wallet. In Phantom, enable Testnet mode under Settings → Developer Settings. An unchanged order continues after wallet sign-in.
4. Wait for **Protected** (Korunuyor). A pending request is still being checked.
5. About a minute later the demo store lowers that product's price by itself (jury mode, [`agent/src/jury.ts`](../agent/src/jury.ts)). After two price checks at least 20 seconds apart, the refund is paid: a push arrives, and **Refunds** (İadeler) shows the test USDC and the transaction link.

## What we built since Dec 1

CashDiff existed before this track as a browser extension, a web dashboard and an Anchor program on devnet (the [root README](../README.md)). **This app is the new part, built from Dec 6.** Everything in `mobile/` is new, along with these pieces behind it:

- **The Android app** (`mobile/`), from the official Solana Mobile template:
  - wallet sign-in: Mobile Wallet Adapter and Sign In With Solana are the account, with no email
  - a public list of watched prices, in lira and in dollars, before sign-in
  - a "tracking started" notice when a purchase is protected
  - share to track from a store app
  - the Purchases, Product and Refunds screens
  - the Seeker Genesis Token badge
  - the CashDiff brand look
- **The CoinGecko proxy:** a Supabase Edge Function, [`supabase/functions/market`](../supabase/functions/market). It holds the API key, caches CoinGecko's answer and serves the USDC/TRY rate and its history.
- **Push on payout:**
  - a `push_tokens` table ([migration](../supabase/migrations/20261208000000_push_tokens.sql)) that the app registers its Expo token in
  - an Expo push the price agent sends when it pays a refund ([`agent/src/push.ts`](../agent/src/push.ts))
- **Digital Asset Links** for `com.cashdiff.app` on cashdiff.com, so the wallet can verify the app's dApp identity.

What we reused without changing it: the on-chain program, the pool on devnet, the `create-policy` function and the price agent that checks prices and pays refunds. The contracts are in [`docs/INTERFACES.md`](../docs/INTERFACES.md) §15.

## How CoinGecko API is used

CoinGecko answers the question a Turkish shopper actually has: **"did the price really change, or only the lira?"**

**The payout rate.** CoinGecko's USDC price in lira is the rate the on-chain pool pays refunds at. Every 10 minutes the price agent reads it, checks it against Binance and BtcTurk (their median must be within 2%), and writes it to the pool ([`agent/src/rate.ts`](../agent/src/rate.ts), INTERFACES §11). A refund is the lira difference divided by that rate. If CoinGecko can't be read, the exchanges' median is used for that round.

**Where the app's data comes from.** The app never calls CoinGecko itself. It calls our Supabase Edge Function [`market`](../supabase/functions/market/handler.ts) (`GET /functions/v1/market?days=N`), which calls two CoinGecko endpoints:

| CoinGecko endpoint                                                          | What we use it for                     |
| --------------------------------------------------------------------------- | -------------------------------------- |
| `/simple/price?ids=usd-coin&vs_currencies=try&include_last_updated_at=true` | The USDC price in lira now             |
| `/coins/usd-coin/market_chart?vs_currency=try&days=365&interval=daily`      | One USDC/TRY rate per day, a year back |

**The API key never ships in the APK.**

- The key is a secret of the Edge Function. The APK holds only the Supabase URL and the public anon key (see [`.env.example`](.env.example)).
- The function fetches the full 365 days once and caches the answer for 5 minutes. Every `days` value is cut from that one answer, so the app can't use up the quota.
- If CoinGecko is down, the function serves its last answer. If there's none, the app still shows the refunds and the lira prices, with a note that the rate isn't available.

**What the app does with it.**

1. **Product screen: the price in lira and in dollars** ([`features/product/`](features/product/)).
   - It charts the product's price over time, in lira and in dollars.
   - The lira prices are our own reads of the store page (`price_observations`).
   - Each one is turned into USDC with the rate for that day.
   - Above the chart, a one-line verdict compares the change in lira with the change in dollars. It says whether the price really dropped, really rose, or only rose because the lira fell ("The price didn't really rise, the lira fell.").
2. **Refunds screen: "what your refund is really worth"** ([`features/refunds/`](features/refunds/)).
   - For each USDC refund, it shows the refund in lira on the day it was paid, next to the same USDC in lira today.
   - The difference is what you kept by holding dollars instead of lira.
3. **Credit.** Every view that shows CoinGecko numbers carries "Data provided by CoinGecko", linked to the coin page ([`components/coingecko-attribution.tsx`](components/coingecko-attribution.tsx)), as CoinGecko's attribution guide asks.

All the money math uses whole numbers: kuruş per USDC and micro-USDC, the same formula the on-chain payout uses.

## How Solana Mobile is used

- **The official template.** The app was created with `npx solana-mobile@latest create` (`expo-kit-minimal`): Expo, React Native and Solana Kit.
- **Mobile Wallet Adapter through Seeker Connect** ([`components/seeker-wallet-provider.tsx`](components/seeker-wallet-provider.tsx)). In Settings, the "Cüzdanla giriş yap" (sign in with wallet) button connects the wallet and asks for **Sign In With Solana** in the same wallet launch. **The wallet is the account:** Supabase's Web3 sign-in turns the signed message into a session, with no email. Before using the answer, the app checks three things ([`features/wallet/`](features/wallet/)):
  - the address is the key that signed
  - the signed text carries this sign-in's random nonce
  - the Ed25519 signature is valid
- **It works with an empty wallet.** Signing costs nothing and needs no SOL. Refunds are paid into the wallet by the program, so the user never sends a transaction.
- **The dApp identity** is CashDiff at https://www.cashdiff.com. The site serves `/.well-known/assetlinks.json` for `com.cashdiff.app`, so the wallet can verify the app.
- **The Seeker Genesis Token** ([`features/genesis/`](features/genesis/)):
  - The app checks the payout wallet for a Seeker Genesis Token on mainnet with Solana Mobile's `@solana-mobile/skr-genesis-token`.
  - Holders get a "Seeker Genesis #N" badge in Settings.
  - The check only decides what the app shows. Any real perk would be checked again on the server with the Sign In With Solana proof, as Solana Mobile's docs advise.
- **Made for the phone.**
  - Android's Share menu is how a purchase gets in: from a store app, tap Share → CashDiff.
  - A push arrives when the refund is paid, and tapping it opens the Refunds tab.
  - Neither makes sense on a desktop.

## Tabs

| Tab                      | File                                                   | What it shows                                                   |
| ------------------------ | ------------------------------------------------------ | --------------------------------------------------------------- |
| Alışverişler (Purchases) | [`app/(tabs)/index.tsx`](<app/(tabs)/index.tsx>)       | Tracked products, filled by share-to-track                      |
| İadeler (Refunds)        | [`app/(tabs)/refunds.tsx`](<app/(tabs)/refunds.tsx>)   | The USDC balance, payouts, and what each refund is really worth |
| Ayarlar (Settings)       | [`app/(tabs)/settings.tsx`](<app/(tabs)/settings.tsx>) | Wallet sign-in and the payout wallet                            |

All user-facing text is in [`constants/copy.ts`](constants/copy.ts). It's Turkish first, with English under the same keys. The app follows the phone's language: a phone set to Turkish shows Turkish, any other phone shows English. To force one language for a demo build, set `EXPO_PUBLIC_APP_LANG=tr` or `en` in `.env`.

## Design

The app uses the CashDiff look, the same as the website (docs/PRODUCT.md, "Brand"):

- white screens with ink text and ink buttons; a dark theme on night blue
- one very large amount per screen, hairline rows instead of cards, text tabs at the bottom
- yellow only for refund money; status is a green dot, paid is the small dropped triangle

- **Colors and text styles** are in [`constants/theme.ts`](constants/theme.ts). Use `ui.*` and `colors.*` there instead of hex codes.
- **Shared pieces** are in `components/`: `Wordmark`, `Pill` (status lines), `AppButton`, `ReceiptRow` and `EmptyState`.
- **The fonts** are CashDiff Sans (Regular, Medium, SemiBold) and Outfit Bold for the wordmark only, in [`assets/fonts/`](assets/fonts/) (SIL Open Font License, [`OFL.txt`](assets/fonts/OFL.txt)), bundled by the `expo-font` plugin in `app.json`. On Android each weight is its own family, so pick the family from `fonts` instead of setting `fontWeight`.
- **The app icon and splash** are the brand mark, a yellow "dropped dot" triangle on navy.
- **Share to track** (`app/track.tsx`) uses the same theme as the rest of the app.

## Supabase settings

Copy `.env.example` to `.env` and fill in the project URL and anon key. Both are public. The CoinGecko key is not in the app; it lives in the Supabase `market` function's secrets. Without `.env`, screens that need the server say so instead of crashing.

There's one Supabase client, [`utils/supabase.ts`](utils/supabase.ts). It keeps the session in AsyncStorage, and `useSession()` gives the signed-in session to any screen.

## Sign-in: the wallet is the account

Settings ([`app/(tabs)/settings.tsx`](<app/(tabs)/settings.tsx>)) uses the code in [`features/wallet/`](features/wallet/). There's no email and no password (#127).

1. **"Cüzdanla giriş yap"** ([`wallet-sign-in.tsx`](features/wallet/wallet-sign-in.tsx)) connects through Mobile Wallet Adapter and asks for Sign In With Solana in the same wallet launch ([`use-wallet-proof.ts`](features/wallet/use-wallet-proof.ts)).
2. **The app checks the answer** before using it:
   - the address is the key that signed
   - the signed text carries this sign-in's random nonce
   - the Ed25519 signature is valid
3. **Supabase signs the user in** with the exact message and signature (`signInWithWeb3`). It checks them again and finds or creates the account for that address.
4. **The same wallet becomes the payout wallet** (`users.wallet_address`). If it's already on another account ("Bu cüzdan başka bir CashDiff hesabına bağlı"), the app signs out again.

Signing is free and needs no SOL, so it works with an empty wallet. Sign-out is `scope: 'local'` and deletes this phone's push token first.

**Supabase must allow it:** the Web3 (Solana) provider on, and `https://www.cashdiff.com` on the auth URL allow-list (INTERFACES §15).

**Older sessions** that signed in with an email code before Dec 9 still work: Settings shows the email and links a payout wallet the old way ([`wallet-feature.tsx`](features/wallet/wallet-feature.tsx)).

The pure rules (sign-in request, answer check, what to show) are in [`wallet-logic.ts`](features/wallet/wallet-logic.ts) and tested in `wallet-logic.test.ts`. The sign-in card is tested in `wallet-sign-in.test.tsx`.

## Before sign-in

The Purchases tab shows what CashDiff watches ([`watched-feature.tsx`](features/product/watched-feature.tsx)), even before sign-in. It lists real-store products from the public `watched_products` view, with each price's change over the last 30 days in lira and in dollars, and "Data provided by CoinGecko". A signed-in user with no purchases yet sees the same list.

## Refunds

The Refunds tab ([`app/(tabs)/refunds.tsx`](<app/(tabs)/refunds.tsx>)) uses the code in [`features/refunds/`](features/refunds/).

- **Balance.** The saved payout wallet's test-USDC balance, read from the devnet RPC for the mint in `program/devnet.json`.
- **Refunds.** Confirmed `claims` (RLS returns only the user's own) with the product title and an explorer link.
- **What a refund is worth** (INTERFACES §15).
  - It compares the refund in lira on the UTC day it was paid with the same USDC in lira today.
  - Rates come from the `market` function, and the card shows "Data provided by CoinGecko".
  - If the rate can't be read, the refunds still show.
- **Refresh.** Refunds are read again every 30 s, when you come back to the tab, and when you pull down, so a refund shows up even without push. The balance isn't polled, because the public devnet RPC rate-limits.

## Share to track

[`app/track.tsx`](app/track.tsx) and [`features/track/`](features/track/) handle this.

1. **Opening it.** The screen opens three ways:
   - A store app's Share menu → CashDiff. [`expo-share-intent`](https://github.com/achorein/expo-share-intent) adds an Android `SEND` filter for `text/*`, and `ShareIntentRouter` in the root layout opens `/track` with the shared text.
   - The deep link `cashdiff://track?url=<encoded link>`.
   - The "Alışverişi koru" button on Home. Type the complete link and tap "Sipariş bilgilerine geç", or use "Panodan yapıştır" to advance directly with a supported clipboard link.
2. **Checking the link.** The screen takes the first link in the text and checks the store:
   - Vatan, MediaMarkt and the demo store can be protected.
   - Trendyol (including `ty.gl` links), Hepsiburada, n11, Teknosa and Amazon get "not supported yet".
3. **Sending.** The user enters the price paid, the order number and the day, and the app sends `create-policy` (INTERFACES §5).
4. **Status.** It re-reads the `policy_requests` row every 3 s until it's accepted or rejected.

To try it on an emulator without a store app:

```bash
adb shell am start -a android.intent.action.SEND -t text/plain --es android.intent.extra.TEXT "https://cashdiff-demo-store.vercel.app/" com.cashdiff.app
adb shell am start -a android.intent.action.VIEW -d "cashdiff://track?url=https%3A%2F%2Fcashdiff-demo-store.vercel.app%2F"
```

## Push on payout

When the agent pays a refund, the phone gets "Fiyat düştü: ₺X fark, Y USDC cüzdanında". Tapping it opens the Refunds tab (docs/INTERFACES.md §15). The code is in `features/push/`.

- **After protection is accepted**, the app can ask for notification permission. You can also opt in from Settings. When permission is already granted, the signed-in app registers silently using `register_push_token()`.
- **Sign-out** deletes the token first, then ends the session.
- **Pushes show while the app is open too.**
- **Two things a build needs before a real token arrives:**
  1. **The EAS project id.** Done: `@barisp/cashdiff`, in `app.json` (`extra.eas.projectId`).
  2. **The FCM V1 key.** Done: uploaded to EAS (Firebase project `cashdiff-432cd`).
  3. **`google-services.json` in this folder.** It's gitignored, so ask Barış for it privately. `app.config.ts` uses it only when it's there. Without it the app still builds, just without push. EAS cloud builds get it from the `GOOGLE_SERVICES_JSON` file secret.
- Without a token, the app goes on without push. Refunds still show on the next refresh.
- `expo-notifications` is a native module, so after pulling this you need a new build (`npx expo run:android`), not just a Metro reload.

## Run it on an emulator

You need Node 20+, JDK 17 and the Android SDK. `npx -y solana-mobile@latest doctor` checks all three.

```bash
npm install                                   # .npmrc pins the official npm registry, because a mirror can lag behind
npx solana-mobile@latest emulator create cashdiff
npx solana-mobile@latest emulator start cashdiff
gh release download v2.1.1 -R solana-mobile/mobile-wallet-adapter -p fakewallet-v1-debug.apk
adb install -r fakewallet-v1-debug.apk        # the test wallet: no SOL and no passcode needed
npm run android                               # builds and installs the app, then starts the dev server
```

Expo Go can't run this app. Mobile Wallet Adapter is a native module, so the app needs the development build that `npm run android` makes.

On Windows:

- If the emulator closes right after it starts, start it with software graphics: `emulator -avd cashdiff -gpu swiftshader_indirect`.
- If `adb devices` shows `unauthorized`, run `adb kill-server`, then `adb devices`.
- **Build fails with "Filename longer than 260 characters":** the SDK's default CMake 3.22.1 comes with a ninja that ignores Windows long paths. Fix it like this:
  1. Turn on long paths once (`LongPathsEnabled` = 1).
  2. Install a newer CMake: `sdkmanager "cmake;3.31.6"`.
  3. Add `cmake.dir=C:/Users/<you>/AppData/Local/Android/Sdk/cmake/3.31.6` to `android/local.properties`. Use forward slashes there, because a backslash escapes the next character in a `.properties` file.
  4. Delete the old `.cxx` folders and build again.
- `npx expo prebuild` deletes `android/local.properties` with its `cmake.dir` line, so write that file again after a prebuild, for example after changing `app.json`.
- Build only what the emulator runs while testing: `cd android && gradlew assembleRelease -PreactNativeArchitectures=x86_64`. The first build takes about 25 minutes.
- If the emulator freezes during a build, give it less memory (`hw.ramSize=4096` in its `config.ini`), or run `gradlew --stop` first.

## Testing

Tests run on [Vitest](https://vitest.dev) with [React Native Testing Library](https://callstack.github.io/react-native-testing-library/). No emulator, device or wallet app is needed, so the whole suite runs in a couple of seconds and works in CI.

```bash
npm run test           # run once
npm run test:watch     # re-run on change
npm run test:coverage  # run once with a coverage report
```

`npm run ci` runs the suite alongside the type check, linter and formatter.

### Three layers of tests

L1 and L2 both run on every commit and need nothing but Node. L3 drives the built app on an emulator against a real wallet app, so it runs when you ask for it.

| Layer  | Scope                                         | Example                                                           |
| ------ | --------------------------------------------- | ----------------------------------------------------------------- |
| **L1** | Pure functions, no React                      | [`ellipsify.test.ts`](utils/ellipsify.test.ts)                    |
| **L2** | Components and hooks, wallet transport mocked | [`track-feature.test.tsx`](features/track/track-feature.test.tsx) |
| **L3** | The built app, a real emulator, a real wallet | [`e2e/fakewallet.sh`](e2e/fakewallet.sh)                          |

**L1** tests import a function and assert on its output — the formatting helpers in [`utils/`](utils) are the whole of it, because that is the whole of this template's logic that does not need React.

Transaction building is deliberately _not_ tested at L1. Building the memo instruction is a single call into [`@solana-program/memo`](https://www.npmjs.com/package/@solana-program/memo); wrapping it in a function just to unit test it would only assert that a dependency and a template string work. What is worth pinning is that pressing the button hands the wallet the right instruction, and that is an L2 assertion. Extract a helper when a transaction grows logic of its own — branching, several instructions, computed amounts — and test it at L1 then.

**L3** tests are the only ones that prove the app can actually talk to a wallet, because they are the only ones that do not mock the transport. They drive the emulator through `adb`, hand off to [fakewallet](https://github.com/solana-mobile/mobile-wallet-adapter), and come back — including the paths where the wallet declines or fails, which is where unhandled rejections hide. They need an emulator and a wallet APK, so they sit outside `npm run ci`; see [`e2e/README.md`](e2e/README.md).

```bash
npm run e2e
```

**L2** tests render real components and press real buttons. The only thing replaced is the Seeker Connect transport — `useSeekerWallet()` is mocked so that no wallet app is launched and no RPC request leaves the process:

```tsx
vi.mock('@/components/seeker-wallet-provider', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/components/seeker-wallet-provider')>()),
  useSeekerWallet: () => wallet.current,
}))
```

Everything else — `View`, `Text`, `Button`, React Query, the network provider — is the real implementation. Shared helpers live in [`test/test-utils.tsx`](test/test-utils.tsx): `renderWithProviders` wraps a tree in a fresh React Query client, and `createSeekerWalletMock` builds the stand-in wallet.

### Writing tests

A few conventions worth knowing before you add to the suite.

**`render` is async.** React Native Testing Library v14 returns a promise from `render`, `fireEvent` and `rerender`. Await them, and query through the awaited result rather than the `screen` global:

```tsx
const screen = await renderWithProviders(<TrackFeature sharedText={DEMO} />)
await fireEvent.press(screen.getByText(/^ayarlara git$/i))
```

The `screen` export is reassigned internally by `render`, which a static ESM import will not observe — so it stays stuck on the "render has not been called" stub. The awaited render result carries the same queries and always works.

**Match button labels case-insensitively.** Android's `Button` uppercases its title, so the rendered text is `SIGN TRANSACTION`. A `/sign transaction/i` regex keeps tests readable and platform-independent. Anchor it (`/^connect$/i`) when one label is a substring of another.

**Prefer roles over text.** `getByRole('button', { name: ... })` asserts the element is actually reachable by assistive technology, which `getByText` does not.

### How it works

[`vitest-native`](https://github.com/danfry1/vitest-native) makes React Native loadable under Vitest: it applies the Babel transform React Native's Flow-typed source needs and mocks the native module boundary. Configuration lives in [`vitest.config.mts`](vitest.config.mts).

Tests execute the real `react-native` package rather than a reimplementation, so the rendered tree contains genuine host components (`RCTView`, `RCTText`) with real accessibility props. The platform is pinned to `android`, matching Mobile Wallet Adapter, and presets supply native mocks for Reanimated, Gesture Handler, Safe Area Context and Async Storage.

The config file uses the `.mts` extension because this package is CommonJS; a plain `vitest.config.ts` would be loaded as CJS and fail.

> React Native Testing Library v14 requires Node 22.13 or newer.
