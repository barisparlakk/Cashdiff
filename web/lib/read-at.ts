// Formats an ISO timestamp for public devnet pool-read labels: date, 24h Istanbul time, UTC+3.

const LOCALE = { tr: "tr-TR", en: "en-GB" } as const;
type Lang = keyof typeof LOCALE;

const ISTANBUL_TZ = "Europe/Istanbul";

/**
 * Formats an ISO timestamp with short localized date, 24-hour Europe/Istanbul time, and UTC+3.
 * Example: "27 Ara 03:05 UTC+3" (tr) / "27 Dec 03:05 UTC+3" (en).
 */
export function formatReadAt(iso: string, lang: Lang): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const locale = LOCALE[lang];
  const dayMonth = date.toLocaleDateString(locale, {
    day: "numeric",
    month: "short",
    timeZone: ISTANBUL_TZ,
  });
  const clock = date.toLocaleTimeString(locale, {
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    timeZone: ISTANBUL_TZ,
  });
  return `${dayMonth} ${clock} UTC+3`;
}
