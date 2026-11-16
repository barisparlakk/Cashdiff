// Stores where a purchase can be protected: the agent must be able to read the product page
// to check the price (docs/INTERFACES.md "Store support"). Hepsiburada, Trendyol, n11 and Teknosa
// block the agent, so they're shadow-mode only and get 404 unsupported_store here.

export type PolicyStore = 'demo' | 'vatan' | 'mediamarkt';

const DEFAULT_DEMO_HOSTS = ['cashdiff-demo-store.vercel.app', 'demo.cashdiff.com'];

export function policyStoreForUrl(url: string, extraDemoHosts: string[] = []): PolicyStore | null {
  const host = new URL(url).hostname.toLowerCase();
  if ([...DEFAULT_DEMO_HOSTS, ...extraDemoHosts].includes(host)) return 'demo';
  if (/(^|\.)vatanbilgisayar\.com$/.test(host)) return 'vatan';
  if (/(^|\.)mediamarkt\.com\.tr$/.test(host)) return 'mediamarkt';
  return null;
}
