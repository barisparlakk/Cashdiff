// What a shared link is (docs/INTERFACES.md §15, share to track). The store rules mirror
// supabase/functions/_shared/policy-stores.ts: create-policy decides again on the server, this only
// lets the app say "not supported yet" before the user types anything.

export type PolicyStore = 'demo' | 'vatan' | 'mediamarkt'

export type LinkKind =
  | { kind: 'supported'; store: PolicyStore; url: string }
  | { kind: 'unsupported'; storeName: string; url: string }
  | { kind: 'not_a_store'; url: string }
  | { kind: 'no_link' }

const DEMO_HOSTS = ['cashdiff-demo-store.vercel.app', 'demo.cashdiff.com']

/** Stores the agent can't read yet (INTERFACES "Store support"), with the name the user knows. */
const UNSUPPORTED: [RegExp, string][] = [
  [/(^|\.)trendyol\.com$|^ty\.gl$/, 'Trendyol'], // ty.gl: the Trendyol app's share links
  [/(^|\.)hepsiburada\.com$/, 'Hepsiburada'],
  [/(^|\.)n11\.com$/, 'n11'],
  [/(^|\.)teknosa\.com$/, 'Teknosa'],
  [/(^|\.)amazon\.com\.tr$/, 'Amazon'],
]

export const STORE_NAMES: Record<PolicyStore, string> = {
  demo: 'CashDiff Demo Store',
  mediamarkt: 'MediaMarkt',
  vatan: 'Vatan Bilgisayar',
}

/** The first http(s) link in shared text. Store apps often send "Look at this! https://…". */
export function firstLink(text: string | null | undefined): string | null {
  const match = text?.match(/https?:\/\/[^\s<>"'“”]+/i)
  if (!match) return null
  // Trailing punctuation from a sentence isn't part of the link.
  const url = match[0].replace(/[.,;:!?)\]]+$/, '')
  try {
    return new URL(url).protocol.startsWith('http') ? url : null
  } catch {
    return null
  }
}

// Amazon is browsable in the watched list, but cannot be protected.
export function productStoreForUrl(url: string): PolicyStore | 'amazon' | null {
  let parsed: URL
  try {
    parsed = new URL(url)
  } catch {
    return null
  }
  if (!['https:', 'http:'].includes(parsed.protocol) || parsed.username || parsed.password || parsed.port) return null
  const host = parsed.hostname.toLowerCase()
  if (/(^|\.)amazon\.com\.tr$/.test(host)) return 'amazon'
  if (DEMO_HOSTS.includes(host)) return 'demo'
  if (/(^|\.)vatanbilgisayar\.com$/.test(host)) return 'vatan'
  if (/(^|\.)mediamarkt\.com\.tr$/.test(host)) return 'mediamarkt'
  return null
}

export function policyStoreForUrl(url: string): PolicyStore | null {
  const store = productStoreForUrl(url)
  return store === 'amazon' ? null : store
}

export function classifyLink(text: string | null | undefined): LinkKind {
  const url = firstLink(text)
  if (!url) return { kind: 'no_link' }
  const store = policyStoreForUrl(url)
  if (store) return { kind: 'supported', store, url }
  const host = new URL(url).hostname.toLowerCase()
  const known = UNSUPPORTED.find(([re]) => re.test(host))
  return known ? { kind: 'unsupported', storeName: known[1], url } : { kind: 'not_a_store', url }
}

/**
 * What the user typed as the price, in kuruş. Accepts Turkish and plain formats:
 * "12.999,90", "12999,9", "₺12.999", "12999.90 TL", "12 999". Null if it isn't a sane price.
 */
export function parseLiraToKurus(input: string): number | null {
  let s = input.replace(/₺|TL|TRY/gi, '').replace(/[\s ]/g, '')
  if (!/^[\d.,]+$/.test(s)) return null
  if (s.includes(',')) {
    // Turkish: dots group thousands, the comma is the decimal point.
    if (s.indexOf(',') !== s.lastIndexOf(',')) return null
    s = s.replace(/\./g, '').replace(',', '.')
  } else if (/^\d{1,3}(\.\d{3})+$/.test(s)) {
    s = s.replace(/\./g, '') // "12.999" is twelve thousand, not twelve
  }
  if (!/^\d+(\.\d{1,2})?$/.test(s)) return null
  const [whole, frac = ''] = s.split('.')
  const kurus = Number(whole) * 100 + Number(frac.padEnd(2, '0'))
  return Number.isSafeInteger(kurus) && kurus > 0 && kurus <= 10_000_000_00 ? kurus : null
}

/** kuruş → "12.999,90 ₺" */
export function formatKurus(kurus: number): string {
  const lira = Math.floor(kurus / 100)
  const rest = String(kurus % 100).padStart(2, '0')
  return `${lira.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.')},${rest} ₺`
}

/** A kuruş amount from a link as the form's "12.999,90", or empty when it isn't a sane amount. */
export function priceInput(kurus: string | undefined): string {
  if (!kurus || !/^\d{1,12}$/.test(kurus)) return ''
  const n = Number(kurus)
  return n > 0 ? formatKurus(n).replace(/\s*₺$/, '') : ''
}

/** A short readable label from a product URL's path (falls back to its host). */
export function summarizeProductUrl(url: string): string {
  try {
    const parsed = new URL(url)
    const segments = parsed.pathname
      .split('/')
      .map((s) => s.trim())
      .filter(Boolean)
    const raw = segments[segments.length - 1]
    if (!raw) return parsed.hostname.replace(/^www\./, '')
    const cleaned = decodeURIComponent(raw)
      .replace(/\.html?$/i, '')
      .replace(/^_+/, '')
      .replace(/[-_]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
    return cleaned || parsed.hostname.replace(/^www\./, '')
  } catch {
    return url
  }
}
