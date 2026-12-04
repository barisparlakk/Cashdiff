// Payout notifications: which confirmed claims are new since the last check, and what to say.
// Used by background.js (notifications) and popup.js (paid amounts in the list).

export const SEEN_KEY = 'seenPayouts';
export const DASHBOARD_URL = 'https://www.cashdiff.com/app';
export const explorerTx = (sig) => `https://explorer.solana.com/tx/${sig}?cluster=devnet`;
export const SAVE_URL = 'https://www.cashdiff.com/app/save';

/**
 * A refund in lira at the pool's rate, rounded like the dashboard's "Save it" line
 * (web/app/app/Dashboard.tsx, SaveLine; docs/INTERFACES.md §15): kuruş to show, whole lira for the link.
 * null when the rate is unknown or nothing was paid.
 */
export function refundLira(microUsdc, kurusPerUsdc) {
  if (!(microUsdc > 0) || !(kurusPerUsdc > 0)) return null;
  const kurus = Math.round((microUsdc * kurusPerUsdc) / 1e6);
  return { kurus, amount: Math.round(kurus / 100) };
}

export const saveUrl = (amount) => `${SAVE_URL}?amount=${amount}`;

/** "₺1.234,56" / "₺1,234.56", like the web's formatTry. */
export const formatTry = (kurus, lang) =>
  (kurus / 100).toLocaleString(lang === 'en' ? 'en-US' : 'tr-TR', { style: 'currency', currency: 'TRY', currencyDisplay: 'narrowSymbol' });

/**
 * A payout notification's id carries what its buttons need, since the service worker may have
 * stopped by the time someone clicks: "payout:<tx signature or claim id>" plus "|<lira>" when the
 * refund's lira amount is known.
 */
export function payoutNotificationId(claim, amount) {
  return `payout:${claim.txSignature ?? claim.id}${amount != null ? `|${amount}` : ''}`;
}

/** The buttons' links for a notification id, in button order: the transaction, then "Save it". */
export function payoutLinks(id) {
  if (!id.startsWith('payout:')) return [];
  const [ref, lira] = id.slice('payout:'.length).split('|');
  const links = [];
  if (ref && !/^\d+$/.test(ref)) links.push({ kind: 'tx', url: explorerTx(ref) });
  if (/^\d+$/.test(lira ?? '') && Number(lira) > 0) links.push({ kind: 'save', url: saveUrl(Number(lira)) });
  return links;
}

/**
 * Claims not seen before. The first check for a user only remembers what's already there, so
 * installing the extension or signing in doesn't replay old payouts.
 * @param {{ id: number }[]} claims
 * @param {{ user: string, ids: number[] } | undefined} seen what was stored last time
 * @returns {{ fresh: object[], seen: { user: string, ids: number[] } }}
 */
export function newPayouts(claims, seen, user) {
  const ids = claims.map((c) => c.id);
  if (!seen || seen.user !== user) return { fresh: [], seen: { user, ids } };
  const known = new Set(seen.ids);
  const fresh = claims.filter((c) => !known.has(c.id));
  // Keep the newest 50 ids: enough to never re-notify, small enough for storage.
  return { fresh, seen: { user, ids: [...new Set([...ids, ...seen.ids])].slice(0, 50) } };
}

/** "1,85" / "1.85": USDC to two decimals, rounded down so we never overstate a payout. */
export function formatUsdc(micro, lang) {
  const n = Math.floor(micro / 1e4) / 100;
  return new Intl.NumberFormat(lang === 'en' ? 'en-US' : 'tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n);
}

/** A readable product name: the stored title, else the URL's last path segment. */
export function productLabel(claim) {
  if (claim.title) return claim.title;
  try {
    const slug = decodeURIComponent(new URL(claim.productUrl).pathname.split('/').pop() ?? '');
    return slug.replace(/\.html?$/, '').replace(/-p-\d+$/, '').replace(/-/g, ' ') || null;
  } catch {
    return null;
  }
}

/** Notification title and text in the user's language. t = CashDiffI18n.STRINGS[lang]. */
export function payoutMessage(claim, t, lang, formatTL) {
  const usdc = formatUsdc(claim.amountUsdc, lang);
  const drop = claim.purchasePrice != null && claim.paidOnPrice != null ? claim.purchasePrice - claim.paidOnPrice : null;
  const name = productLabel(claim) ?? t.product;
  return {
    title: t.paidTitle(usdc),
    message: drop > 0 ? t.paidBody(name, formatTL(drop, lang)) : t.paidBodyNoDrop(name),
  };
}
