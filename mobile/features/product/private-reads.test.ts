import { createClient } from '@supabase/supabase-js'
import { expect, it } from 'vitest'
import { readPayouts } from '../refunds/refunds-api'
import { readPurchase, readPurchases } from './product-api'

it('pins all private reads to the query owner even when the client now uses another account', async () => {
  const requests: URLSearchParams[] = []
  const db = createClient('https://example.test', 'anon', {
    accessToken: async () => 'second-account-token',
    global: {
      fetch: async (url) => {
        requests.push(new URL(String(url)).searchParams)
        return new Response('[]', { status: 200 })
      },
    },
  })
  await readPurchases(db, 'first')
  await readPurchase(db, 'first', 'policy')
  await readPayouts(db, 'first')
  expect(requests[0].get('user_id')).toBe('eq.first')
  expect(requests[1].get('user_id')).toBe('eq.first')
  expect(requests[1].get('id')).toBe('eq.policy')
  expect(requests[2].get('policies.user_id')).toBe('eq.first')
  expect(requests[2].get('select')).toContain('policies!inner(')
})
