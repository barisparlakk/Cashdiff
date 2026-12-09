import { describe, expect, it, vi } from 'vitest'
import { createPolicy, purchasedAtFor, readRequest } from '@/features/track/track-api'

function deps(status: number, body: unknown) {
  const fetch = vi.fn(async (_url: string, _init?: RequestInit) => new Response(JSON.stringify(body), { status }))
  return { fetch, d: { supabaseUrl: 'https://p.supabase.co', anonKey: 'anon', accessToken: 'user-token', fetch } }
}

const purchase = {
  productUrl: 'https://cashdiff-demo-store.vercel.app/p/kulaklik',
  orderRef: '  CD-1042 ',
  priceKurus: 1_299_990,
  purchasedAt: new Date('2026-12-06T10:00:00Z'),
}

describe('createPolicy', () => {
  it('sends the purchase with the user’s own token and returns the request id', async () => {
    const { fetch, d } = deps(202, { request_id: 'req-1', status: 'pending' })
    expect(await createPolicy(d, purchase)).toEqual({ ok: true, requestId: 'req-1' })

    const [url, init] = fetch.mock.calls[0]
    expect(url).toBe('https://p.supabase.co/functions/v1/create-policy')
    const h = new Headers(init?.headers)
    expect(h.get('authorization')).toBe('Bearer user-token')
    expect(h.get('apikey')).toBe('anon')
    expect(JSON.parse(String(init?.body))).toEqual({
      product_url: purchase.productUrl,
      order_ref: 'CD-1042',
      purchase_price: 1_299_990,
      currency: 'TRY',
      purchased_at: '2026-12-06T10:00:00.000Z',
    })
  })

  it('maps the function’s errors, keeping the id of the caller’s own earlier request', async () => {
    expect(await createPolicy(deps(428, { error: 'wallet_missing', message: 'x' }).d, purchase)).toEqual({
      ok: false,
      error: 'wallet_missing',
      message: 'x',
      requestId: undefined,
    })
    expect(
      await createPolicy(
        deps(409, { error: 'already_requested', request_id: 'req-0', status: 'accepted' }).d,
        purchase,
      ),
    ).toMatchObject({ ok: false, error: 'already_requested', requestId: 'req-0' })
    expect(await createPolicy(deps(500, { error: 'weird' }).d, purchase)).toMatchObject({ error: 'internal_error' })
    expect(await createPolicy(deps(502, 'not json').d, purchase)).toMatchObject({ error: 'internal_error' })
  })

  it('reports no connection as network', async () => {
    const fetch = vi.fn(async () => {
      throw new TypeError('Network request failed')
    })
    const d = { supabaseUrl: 'https://p.supabase.co', anonKey: 'a', accessToken: 't', fetch }
    expect(await createPolicy(d, purchase)).toEqual({ ok: false, error: 'network', message: null })
  })
})

describe('readRequest', () => {
  it('reads only the status columns of that one row, and the product name once accepted', async () => {
    const row = { id: 'req-1', status: 'accepted', reason: null, observed_price: 1_299_990 }
    const { fetch, d } = deps(200, [{ ...row, policies: { products: { title: 'Kulaklık' } } }])
    expect(await readRequest(d, 'req-1')).toEqual({ ...row, title: 'Kulaklık' })
    expect(fetch.mock.calls[0][0]).toBe(
      'https://p.supabase.co/rest/v1/policy_requests?id=eq.req-1&select=id,status,reason,observed_price,policies(products(title))',
    )
    const pending = { id: 'req-2', status: 'pending', reason: null, observed_price: null, policies: null }
    expect(await readRequest(deps(200, [pending]).d, 'req-2')).toMatchObject({ status: 'pending', title: null })
    expect(await readRequest(deps(200, []).d, 'nope')).toBeNull()
    await expect(readRequest(deps(401, {}).d, 'req-1')).rejects.toThrow('policy_requests 401')
  })
})

describe('purchasedAtFor', () => {
  it('is now for today, and midday of an earlier day otherwise, inside the 7-day window', () => {
    const now = new Date(2026, 11, 6, 9, 30)
    expect(purchasedAtFor(0, now)).toBe(now)
    const sixAgo = purchasedAtFor(6, now)
    expect(sixAgo).toEqual(new Date(2026, 11, 0, 12, 0))
    expect(now.getTime() - sixAgo.getTime()).toBeLessThan(7 * 86_400_000)
    expect(purchasedAtFor(1, now).getTime()).toBeLessThan(now.getTime())
  })
})
