// Money formatting and the payout estimate. Prices are kuruş, USDC is micro-USDC
// (docs/INTERFACES.md §1); never floats until display.

const LOCALE = { tr: "tr-TR", en: "en-GB" } as const;
type Lang = keyof typeof LOCALE;

/** Fixed TRY→USDC rate of the devnet pool (program/devnet.json, `kurusPerUsdc`). */
export const KURUS_PER_USDC = Number(process.env.NEXT_PUBLIC_KURUS_PER_USDC || 4800);
/** Pool default cap per policy, used before a policy exists (program/devnet.json, `capUsdc`). */
export const DEFAULT_CAP_USDC = 5_000_000;

/** kuruş → "₺1.299,00" (tr) or "₺1,299.00" (en) */
export const formatTry = (kurus: number, lang: Lang) =>
  (kurus / 100).toLocaleString(LOCALE[lang], {
    style: "currency",
    currency: "TRY",
    currencyDisplay: "narrowSymbol",
  });

/** micro-USDC → "3,13 USDC" (tr) or "3.13 USDC" (en) */
export const formatUsdc = (micro: number, lang: Lang) =>
  `${(micro / 1e6).toLocaleString(LOCALE[lang], {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} USDC`;

/** Same formula as the program's claim: the drop in USDC at the fixed rate, up to the cap. */
export const estimatePayout = (dropKurus: number, capUsdc: number) =>
  dropKurus <= 0 ? 0 : Math.min(Math.floor((dropKurus * 1e6) / KURUS_PER_USDC), capUsdc);

export const formatDate = (iso: string, lang: Lang) =>
  new Date(iso).toLocaleDateString(LOCALE[lang], { day: "numeric", month: "short" });
