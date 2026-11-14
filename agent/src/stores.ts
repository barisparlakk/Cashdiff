// Supported stores. See docs/INTERFACES.md "Store support".

export type StoreId = 'trendyol' | 'vatan' | 'mediamarkt' | 'amazon' | 'demo';

const HOSTS: [RegExp, StoreId][] = [
  [/(^|\.)trendyol\.com$/, 'trendyol'],
  [/(^|\.)vatanbilgisayar\.com$/, 'vatan'],
  [/(^|\.)mediamarkt\.com\.tr$/, 'mediamarkt'],
  [/(^|\.)amazon\.com\.tr$/, 'amazon'],
  [/(^|\.)demo\.cashdiff\.com$|^localhost$/, 'demo'],
];

// Stores we never fetch server-side: they block plain requests with bot protection,
// and we don't try to get around it. They're handled by the extension (shadow mode).
const BLOCKED = [/(^|\.)hepsiburada\.com$/, /(^|\.)n11\.com$/, /(^|\.)teknosa\.com$/];

export function storeForUrl(url: string): StoreId | null {
  const host = new URL(url).hostname;
  if (BLOCKED.some((re) => re.test(host))) return null;
  return HOSTS.find(([re]) => re.test(host))?.[1] ?? null;
}
