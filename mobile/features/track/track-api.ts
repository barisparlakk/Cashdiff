// The two calls behind share to track (docs/INTERFACES.md §5 and §15): send the purchase to
// create-policy, then read the request row until the agent has decided. Both use the user's own
// session; nothing here holds a key beyond the public anon key.

export type ApiDeps = {
  supabaseUrl: string
  anonKey: string
  accessToken: string
  fetch?: (url: string, init?: RequestInit) => Promise<Response>
  /** Aborts a read that is no longer wanted (the screen left, or the query was cancelled). */
  signal?: AbortSignal
}

export type Purchase = {
  productUrl: string
  orderRef: string
  priceKurus: number
  purchasedAt: Date
}

export type RejectReason =
  | 'price_mismatch'
  | 'exposure_limit'
  | 'fetch_failed'
  | 'not_a_product_page'
  | 'already_protected'
  | 'purchase_unverified'
  | 'internal_error'

export type RequestRow = {
  id: string
  status: 'pending' | 'accepted' | 'rejected'
  reason: RejectReason | null
  observed_price: number | null
  /** The product's name once the request is accepted, for the "tracking started" notice. */
  title: string | null
}

type RawRequestRow = Omit<RequestRow, 'title'> & {
  policies: { products: { title: string | null } | null } | null
}

export type CreateResult =
  { ok: true; requestId: string } | { ok: false; error: CreateError; message: string | null; requestId?: string }

export type CreateError =
  | 'bad_input'
  | 'not_signed_in'
  | 'unsupported_store'
  | 'already_requested'
  | 'wallet_missing'
  | 'internal_error'
  | 'network'

const KNOWN_ERRORS: CreateError[] = [
  'bad_input',
  'not_signed_in',
  'unsupported_store',
  'already_requested',
  'wallet_missing',
  'internal_error',
]

function headers(d: ApiDeps): Record<string, string> {
  return { apikey: d.anonKey, Authorization: `Bearer ${d.accessToken}`, 'Content-Type': 'application/json' }
}

export async function createPolicy(d: ApiDeps, p: Purchase): Promise<CreateResult> {
  const f = d.fetch ?? fetch
  let res: Response
  try {
    res = await f(`${d.supabaseUrl}/functions/v1/create-policy`, {
      method: 'POST',
      headers: headers(d),
      body: JSON.stringify({
        product_url: p.productUrl,
        order_ref: p.orderRef.trim(),
        purchase_price: p.priceKurus,
        currency: 'TRY',
        purchased_at: p.purchasedAt.toISOString(),
      }),
    })
  } catch {
    return { ok: false, error: 'network', message: null }
  }
  const body = await res.json().catch(() => null)
  if (res.status === 202 && typeof body?.request_id === 'string') return { ok: true, requestId: body.request_id }

  const code = KNOWN_ERRORS.includes(body?.error) ? (body.error as CreateError) : 'internal_error'
  const message = typeof body?.message === 'string' ? body.message : null
  // A 409 for the caller's own earlier request carries its id, so the app can show that one's status.
  const requestId = typeof body?.request_id === 'string' ? body.request_id : undefined
  return { ok: false, error: code, message, requestId }
}

export async function readRequest(d: ApiDeps, id: string): Promise<RequestRow | null> {
  const f = d.fetch ?? fetch
  // policies and products come along through policy_id; RLS lets the user read their own policy.
  const q = `id=eq.${encodeURIComponent(id)}&select=id,status,reason,observed_price,policies(products(title))`
  const res = await f(`${d.supabaseUrl}/rest/v1/policy_requests?${q}`, { headers: headers(d), signal: d.signal })
  if (!res.ok) throw new Error(`policy_requests ${res.status}`)
  const rows = (await res.json()) as RawRequestRow[]
  if (!rows[0]) return null
  const { policies, ...row } = rows[0]
  return { ...row, title: policies?.products?.title ?? null }
}

/** The purchase day the user picked (0 = today), as a time create-policy accepts (last 7 days). */
export function purchasedAtFor(daysAgo: number, now = new Date()): Date {
  if (daysAgo === 0) return now
  // Midday of that day, so the time is safely inside the 7-day window whatever the time zone.
  const d = new Date(now)
  d.setDate(d.getDate() - daysAgo)
  d.setHours(12, 0, 0, 0)
  return d
}
