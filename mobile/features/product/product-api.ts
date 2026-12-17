// The Purchases list and the Product screen's reads (docs/INTERFACES.md §6, §15):
// - the user's own `policies` (RLS), with the product and any payout
// - the product's `price_observations` (public)
// - `watched_products` (public view): what CashDiff watches, shown before sign-in (#127)
import type { SupabaseClient } from '@supabase/supabase-js'
import { productStoreForUrl } from '@/features/track/track-url'
import type { Observation, Watched } from './product-logic'

export type PolicyStatus = 'pending' | 'active' | 'paid' | 'expired' | 'cancelled'

export type Purchase = {
  policyId: string
  productId: string
  store: string
  title: string | null
  url: string | null
  purchasePrice: number // kuruş
  purchasedAt: string
  expiresAt: string
  status: PolicyStatus
  /** Confirmed payout in micro-USDC, if any. */
  paidUsdc: number | null
}

type PolicyRow = {
  id: string
  product_id: string
  store: string
  purchase_price: number | string
  purchased_at: string
  expires_at: string
  status: PolicyStatus
  products: { title: string | null; url: string | null } | null
  claims: { amount_usdc: number | string; status: string }[] | { amount_usdc: number | string; status: string } | null
}

const SELECT =
  'id, product_id, store, purchase_price, purchased_at, expires_at, status, products(title, url), claims(amount_usdc, status)'

function matchesStore(url: string, store: string): boolean {
  const parsed = productStoreForUrl(url)
  return parsed !== null && parsed === store
}

function toPurchase(r: PolicyRow): Purchase {
  const claims = Array.isArray(r.claims) ? r.claims : r.claims ? [r.claims] : []
  const paid = claims.find((c) => c.status === 'confirmed')
  return {
    policyId: r.id,
    productId: r.product_id,
    store: r.store,
    title: r.products?.title ?? null,
    url: r.products?.url && matchesStore(r.products.url, r.store) ? r.products.url : null,
    purchasePrice: Number(r.purchase_price),
    purchasedAt: r.purchased_at,
    expiresAt: r.expires_at,
    status: r.status,
    paidUsdc: paid ? Number(paid.amount_usdc) : null,
  }
}

/** The user's protected purchases, newest first. */
export async function readPurchases(db: SupabaseClient, userId: string): Promise<Purchase[]> {
  // RLS uses the session at send time. Also restrict reads to the account in the query key.
  const { data, error } = await db
    .from('policies')
    .select(SELECT)
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
  if (error) throw new Error(error.message)
  return (data as unknown as PolicyRow[]).map(toPurchase)
}

/** One of the user's purchases, or null when it isn't theirs or doesn't exist. */
export async function readPurchase(db: SupabaseClient, userId: string, policyId: string): Promise<Purchase | null> {
  const { data, error } = await db
    .from('policies')
    .select(SELECT)
    .eq('user_id', userId)
    .eq('id', policyId)
    .maybeSingle()
  if (error) throw new Error(error.message)
  return data ? toPurchase(data as unknown as PolicyRow) : null
}

/** How many UTC days of prices the Product screen reads, today included. */
export const CHART_DAYS = 31

/**
 * The product's price, one read per UTC day (the day's last read), oldest first, for the last
 * CHART_DAYS days. One small query per day: the agent reads a demo product every few seconds, so
 * "the newest N reads" covers only the last few hours and the chart never had two days to compare.
 */
export async function readObservations(
  db: SupabaseClient,
  productId: string,
  now = new Date(),
): Promise<Observation[]> {
  const reads = await Promise.all(
    chartDays(now, CHART_DAYS).map(async ({ from, to }) => {
      const { data, error } = await db
        .from('price_observations')
        .select('price, observed_at')
        .eq('product_id', productId)
        .gte('observed_at', from)
        .lt('observed_at', to)
        .order('observed_at', { ascending: false })
        .limit(1)
      if (error) throw new Error(error.message)
      return (data as { price: number | string; observed_at: string }[])[0] ?? null
    }),
  )
  return reads.flatMap((o) => (o ? [{ price: Number(o.price), observed_at: o.observed_at }] : []))
}

/** The last `count` UTC days up to `now`, oldest first, each as [from, to) in ISO time. */
export function chartDays(now: Date, count: number): { from: string; to: string }[] {
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())
  const days: { from: string; to: string }[] = []
  for (let i = count - 1; i >= 0; i--) {
    const start = today - i * 86_400_000
    days.push({ from: new Date(start).toISOString(), to: new Date(start + 86_400_000).toISOString() })
  }
  return days
}

/** Real-store products CashDiff reads, with their first and last price of the last 30 days. */
export async function readWatched(db: SupabaseClient): Promise<Watched[]> {
  const { data, error } = await db
    .from('watched_products')
    .select('id, store, title, url, first_at, first_price, last_at, last_price')
    .limit(200)
  if (error) throw new Error(error.message)
  return (data as Watched[]).filter((row) => matchesStore(row.url, row.store))
}
