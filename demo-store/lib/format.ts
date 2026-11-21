// Formatting helpers. Prices are integer kuruş.

const nf = {
  tr: new Intl.NumberFormat('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
  en: new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
};

/** 240000 → "2.400,00 TL" (Turkish) or "2,400.00 TL" (English) */
export function formatTL(kurus: number, lang: 'tr' | 'en' = 'tr'): string {
  return `${nf[lang].format(kurus / 100)} TL`;
}

/** 240000 → "2400.00" (schema.org price: dot decimal, no thousands separator). Integer math, no floats. */
export function schemaPrice(kurus: number): string {
  return `${Math.floor(kurus / 100)}.${String(kurus % 100).padStart(2, '0')}`;
}

/** Affiliate tags from ?aff=…: short slugs only. */
export function cleanAffiliate(value: unknown): string | null {
  return typeof value === 'string' && /^[a-z0-9_-]{1,32}$/.test(value) ? value : null;
}

/** JSON for a <script type="application/ld+json"> tag, safe against "</script>" in strings. */
export function jsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}

/** Percent below the starting price, rounded down (0 when not lower). 240000 vs 216000 → 10. */
export function discountPercent(price: number, basePrice: number): number {
  return price < basePrice ? Math.floor(((basePrice - price) * 100) / basePrice) : 0;
}

/** A path with the affiliate tag (and other query values) kept, e.g. withQuery('/', { aff, kategori }). */
export function withQuery(path: string, params: Record<string, string | null | undefined>): string {
  const q = new URLSearchParams(Object.entries(params).filter((e): e is [string, string] => !!e[1]));
  const s = q.toString();
  return s ? `${path}?${s}` : path;
}
