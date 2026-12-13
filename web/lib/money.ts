// Money formatting and the payout estimate. Prices are kuruş, USDC is micro-USDC
// (docs/INTERFACES.md §1); never floats until display.

const LOCALE = { tr: "tr-TR", en: "en-GB" } as const;
type Lang = keyof typeof LOCALE;

/**
 * Fallback TRY→USDC rate, used only until the pool's live rate has loaded (the agent keeps
 * the pool's `kurus_per_usdc` at the market rate: docs/INTERFACES.md §11).
 */
export const KURUS_PER_USDC = Number(process.env.NEXT_PUBLIC_KURUS_PER_USDC || 5075);
/** Pool default cap per policy, used before a policy exists (program/devnet.json, `capUsdc`). */
export const DEFAULT_CAP_USDC = 5_000_000;

/** kuruş → "₺1.299,00" (tr) or "₺1,299.00" (en) */
export const formatTry = (kurus: number, lang: Lang) =>
  (kurus / 100).toLocaleString(LOCALE[lang], {
    style: "currency",
    currency: "TRY",
    currencyDisplay: "narrowSymbol",
  });

/** kuruş → US cents at the given kuruş-per-USDC rate (1 USDC ≈ $1). */
export const kurusToUsdCents = (kurus: number, kurusPerUsdc = KURUS_PER_USDC) =>
  Math.round((kurus * 100) / kurusPerUsdc);

/** US cents → "$25.60" (en-US, never "US$"). */
export const formatUsdCents = (cents: number) =>
  (cents / 100).toLocaleString("en-US", { style: "currency", currency: "USD" });

/**
 * Display-only price: Turkish in lira, English in US dollars at the pool's rate (1 USDC ≈ $1).
 * Payout math (`estimatePayout`) always takes kuruş directly.
 */
export const formatPrice = (kurus: number, lang: Lang, kurusPerUsdc = KURUS_PER_USDC) =>
  lang === "tr" ? formatTry(kurus, lang) : formatUsdCents(kurusToUsdCents(kurus, kurusPerUsdc));

/** micro-USDC → "3,13 USDC" (tr) or "3.13 USDC" (en) */
export const formatUsdc = (micro: number, lang: Lang) =>
  `${(micro / 1e6).toLocaleString(LOCALE[lang], {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} USDC`;

/** Same formula as the program's claim: the drop in USDC at the pool's rate, up to the cap. */
export const estimatePayout = (dropKurus: number, capUsdc: number, kurusPerUsdc = KURUS_PER_USDC) =>
  dropKurus <= 0 ? 0 : Math.min(Math.floor((dropKurus * 1e6) / kurusPerUsdc), capUsdc);

/** "18 Kas". In the viewer's time zone unless `timeZone` is given (server-rendered pages). */
export const formatDate = (iso: string, lang: Lang, timeZone?: string) =>
  new Date(iso).toLocaleDateString(LOCALE[lang], { day: "numeric", month: "short", timeZone });

const formatTime = (iso: string, lang: Lang) =>
  new Date(iso).toLocaleTimeString(LOCALE[lang], { hour: "2-digit", minute: "2-digit" });

/** "20 Kas 14:05" (en: "20 Nov 14:05"), always with the date. Local time. */
export const formatDateTime = (iso: string, lang: Lang) => `${formatDate(iso, lang)} ${formatTime(iso, lang)}`;

/** "14:05" today, "20 Kas 14:05" (en: "20 Nov 14:05") on any other day. Local time. */
export function formatWhen(iso: string, lang: Lang, now = Date.now()) {
  return new Date(iso).toDateString() === new Date(now).toDateString()
    ? formatTime(iso, lang)
    : formatDateTime(iso, lang);
}

/** Seconds → "30 gün" / "24 saat" / "1 dakika" (en: "30 days" / "24 hours" / "1 minute"). */
export function formatDuration(secs: number, lang: Lang) {
  const units: [number, string, string, string][] = [
    [86_400, "gün", "day", "days"],
    [3_600, "saat", "hour", "hours"],
    [60, "dakika", "minute", "minutes"],
    [1, "saniye", "second", "seconds"],
  ];
  // Days only from 2 days up, so the 24h rule reads "24 saat", not "1 gün".
  const [size, tr, en1, en] =
    units.find(([s]) => secs >= (s === 86_400 ? 2 * s : s) && secs % s === 0) ?? units[3];
  const n = secs / size;
  return lang === "tr" ? `${n} ${tr}` : `${n} ${n === 1 ? en1 : en}`;
}

/** 0.0412 → "%4" (tr) or "4%" (en) */
export const formatPercent = (ratio: number, lang: Lang) =>
  ratio.toLocaleString(LOCALE[lang], { style: "percent", maximumFractionDigits: 0 });

/** Unix seconds → "18 Kas" */
export const formatUnixDate = (secs: number, lang: Lang, timeZone?: string) =>
  formatDate(new Date(secs * 1000).toISOString(), lang, timeZone);
