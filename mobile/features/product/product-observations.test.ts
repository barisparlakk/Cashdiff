import { createClient } from '@supabase/supabase-js'
import { expect, it } from 'vitest'
import { CHART_DAYS, chartDays, readObservations } from './product-api'

it('chartDays: the last N UTC days, oldest first, each one day long', () => {
  const days = chartDays(new Date('2026-12-14T21:30:00+03:00'), 3)
  expect(days).toEqual([
    { from: '2026-12-12T00:00:00.000Z', to: '2026-12-13T00:00:00.000Z' },
    { from: '2026-12-13T00:00:00.000Z', to: '2026-12-14T00:00:00.000Z' },
    { from: '2026-12-14T00:00:00.000Z', to: '2026-12-15T00:00:00.000Z' },
  ])
})

it('chartDays: uses the UTC date, even after local midnight in Turkey', () => {
  // 01:30 on 15 Dec in Istanbul is still 14 Dec in UTC.
  const days = chartDays(new Date('2026-12-15T01:30:00+03:00'), 1)
  expect(days).toEqual([{ from: '2026-12-14T00:00:00.000Z', to: '2026-12-15T00:00:00.000Z' }])
})

it('reads the last price of each day, so a product read every few seconds still gets a daily chart', async () => {
  const requests: URLSearchParams[] = []
  const db = createClient('https://example.test', 'anon', {
    global: {
      fetch: async (url) => {
        const params = new URL(String(url)).searchParams
        requests.push(params)
        const from = params
          .getAll('observed_at')
          .find((v) => v.startsWith('gte.'))!
          .slice(4)
        // Two days with reads, the rest empty.
        if (from.startsWith('2026-12-13'))
          return Response.json([{ price: '240000', observed_at: '2026-12-13T20:59:50Z' }])
        if (from.startsWith('2026-12-14'))
          return Response.json([{ price: 216000, observed_at: '2026-12-14T18:00:00Z' }])
        return Response.json([])
      },
    },
  })
  const obs = await readObservations(db, 'p1', new Date('2026-12-14T18:30:00Z'))
  expect(requests).toHaveLength(CHART_DAYS)
  expect(requests[0].get('product_id')).toBe('eq.p1')
  expect(requests[0].get('order')).toBe('observed_at.desc')
  expect(requests[0].get('limit')).toBe('1')
  const last = requests[CHART_DAYS - 1].getAll('observed_at')
  expect(last).toContain('gte.2026-12-14T00:00:00.000Z')
  expect(last).toContain('lt.2026-12-15T00:00:00.000Z')
  expect(obs).toEqual([
    { price: 240000, observed_at: '2026-12-13T20:59:50Z' },
    { price: 216000, observed_at: '2026-12-14T18:00:00Z' },
  ])
})

it('fails loudly when a day cannot be read', async () => {
  const db = createClient('https://example.test', 'anon', {
    global: { fetch: async () => Response.json({ message: 'boom' }, { status: 500 }) },
  })
  await expect(readObservations(db, 'p1')).rejects.toThrow('boom')
})
