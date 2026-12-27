// Front-page values that arrive later (docs/TEAM_PLAN.md). Set them here when they're ready.

import { DEFAULT_CAP_USDC, estimatePayout, formatTry } from "../lib/money.ts";

/** Testers who recorded real purchases (from Tue Nov 24). Null hides the line. */
export const TESTER_COUNT: number | null = null;

export const SITE_ROUTES = {
  home: "/",
  start: "/start",
  how: "/how-it-works",
  faq: "/faq",
  about: "/about",
  stores: "/stores",
} as const;

export const REPO_URL = "https://github.com/barisparlakk/Cashdiff";
export const X_URL = "https://x.com/cashdiffapp";
export const EXTENSION_URL = `${REPO_URL}/tree/main/extension#readme`;
export const MOBILE_README_URL = `${REPO_URL}/tree/main/mobile#readme`;
export const APK_URL = `${REPO_URL}/releases/latest`;
export const COINGECKO_USDC_URL = "https://www.coingecko.com/en/coins/usd-coin";

// ---------------------------------------------------------------------------------------------
// The hero receipt's illustrative example. Not live data (the live pool rate is in the strip
// under the hero). English shows it in dollars at one fixed, stated rate; Turkish in lira.

type Lang = "tr" | "en";

/** Illustrative rate for the English example only: ₺ per $1 (USDC ≈ $1). Never fetched. */
export const EXAMPLE_USD_TRY = 50.75;

/** ₺1.299 headphones with a first qualifying drop to ₺1.149, in kuruş. */
export const EXAMPLE = { paid: 129_900, qualifying: 114_900 } as const;

/** The chart's two other example prices: a drop that is back by morning, and a later, lower one. */
export const EXAMPLE_BRIEF_DROP = 122_900;
export const EXAMPLE_LATER_DROP = 109_900;

/** Rate used for the Turkish payout line until the pool's live rate is known. */
const FALLBACK_RATE = 5_075;

const kurusToCents = (kurus: number) => Math.round(kurus / EXAMPLE_USD_TRY);

/** US cents → "$25.60" (en-US) */
export const formatUsdExample = (cents: number) =>
  (cents / 100).toLocaleString("en-US", { style: "currency", currency: "USD" });

/** The example rate as the English caption states it: "₺50.75 = $1". */
export const exampleRateLabel = () => `${formatTry(Math.round(EXAMPLE_USD_TRY * 100), "en")} = $1`;

/**
 * The receipt's three amounts and its payout (micro-USDC). Turkish: lira, payout at the pool's
 * live rate. English: dollars at EXAMPLE_USD_TRY; the dollar difference is paid minus new price
 * in cents so the column adds up, and the payout equals that difference (USDC ≈ $1), capped.
 */
export function exampleReceipt(lang: Lang, kurusPerUsdc?: number) {
  const diffKurus = EXAMPLE.paid - EXAMPLE.qualifying;
  if (lang === "tr") {
    return {
      paid: formatTry(EXAMPLE.paid, lang),
      qualifying: formatTry(EXAMPLE.qualifying, lang),
      diff: formatTry(diffKurus, lang),
      payout: estimatePayout(diffKurus, DEFAULT_CAP_USDC, kurusPerUsdc ?? FALLBACK_RATE),
    };
  }
  const paidCents = kurusToCents(EXAMPLE.paid);
  const qualifyingCents = kurusToCents(EXAMPLE.qualifying);
  const diffCents = paidCents - qualifyingCents;
  return {
    paid: formatUsdExample(paidCents),
    qualifying: formatUsdExample(qualifyingCents),
    diff: formatUsdExample(diffCents),
    payout: Math.min(diffCents * 10_000, DEFAULT_CAP_USDC),
  };
}
