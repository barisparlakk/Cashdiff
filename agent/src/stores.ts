// Supported stores. See docs/INTERFACES.md "Store support".

export type StoreId = 'trendyol' | 'vatan' | 'mediamarkt' | 'amazon' | 'demo';

const HOSTS: [RegExp, StoreId][] = [
  [/(^|\.)trendyol\.com$/, 'trendyol'],
  [/(^|\.)vatanbilgisayar\.com$/, 'vatan'],
  [/(^|\.)mediamarkt\.com\.tr$/, 'mediamarkt'],
  [/(^|\.)amazon\.com\.tr$/, 'amazon'],
  [/(^|\.)demo\.cashdiff\.com$|^localhost$|^127\.0\.0\.1$/, 'demo'],
];

// The deployed demo store's host (e.g. its *.vercel.app name) until demo.cashdiff.com exists.
const DEMO_HOST = process.env.DEMO_STORE_HOST?.toLowerCase();

// Stores we never fetch server-side: they block plain requests with bot protection,
// and we don't try to get around it. They're handled by the extension (shadow mode).
const BLOCKED = [/(^|\.)hepsiburada\.com$/, /(^|\.)n11\.com$/, /(^|\.)teknosa\.com$/];

export function storeForUrl(url: string): StoreId | null {
  const host = new URL(url).hostname;
  if (BLOCKED.some((re) => re.test(host))) return null;
  if (DEMO_HOST && host === DEMO_HOST) return 'demo';
  return HOSTS.find(([re]) => re.test(host))?.[1] ?? null;
}
