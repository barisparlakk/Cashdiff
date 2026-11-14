// Price parsing into integer kuruş. Never use floats for stored money.

/**
 * Parse a price as found in JSON-LD (number or string) into kuruş.
 * Handles "159999.00", "1799", 1544.79, "1.299,00", "2.399", "389,00 TL".
 * Returns null if it can't be parsed confidently.
 */
export function toKurus(value: unknown): number | null {
  if (typeof value === 'number') {
    if (!Number.isFinite(value) || value <= 0) return null;
    return Math.round(value * 100);
  }
  if (typeof value !== 'string') return null;

  let s = value.replace(/[^\d.,]/g, '');
  if (!s) return null;

  const lastDot = s.lastIndexOf('.');
  const lastComma = s.lastIndexOf(',');
  let intPart: string;
  let fracPart = '';

  if (lastDot >= 0 && lastComma >= 0) {
    // Both present: the last one is the decimal separator.
    const dec = Math.max(lastDot, lastComma);
    intPart = s.slice(0, dec).replace(/[.,]/g, '');
    fracPart = s.slice(dec + 1);
  } else if (lastComma >= 0 || lastDot >= 0) {
    const sep = lastComma >= 0 ? ',' : '.';
    const parts = s.split(sep);
    const last = parts[parts.length - 1];
    // A single separator followed by exactly 3 digits is a thousands separator ("2.399" = 2399 TL).
    // Anything else (1-2 digits) is a decimal part.
    if (parts.length > 2 || last.length === 3) {
      intPart = parts.join('');
    } else {
      intPart = parts.slice(0, -1).join('');
      fracPart = last;
    }
  } else {
    intPart = s;
  }

  if (!/^\d+$/.test(intPart) || !/^\d{0,2}$/.test(fracPart)) return null;
  const kurus = Number(intPart) * 100 + Number(fracPart.padEnd(2, '0') || '0');
  return Number.isSafeInteger(kurus) && kurus > 0 ? kurus : null;
}
