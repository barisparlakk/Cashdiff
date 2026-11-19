import { test } from 'node:test';
import assert from 'node:assert/strict';
import { commissionFor, latestByOrder, nextStatus } from './commission';
import type { AffiliateEvent, Order } from './types';

const T0 = Date.parse('2026-11-19T10:00:00Z');
const WINDOW = 120;
const order = (over: Partial<Order> = {}): Order => ({
  id: 'o1',
  order_no: 'DM-0000000001',
  product_id: 'p1',
  product_slug: 'aurora-anc-kablosuz-kulaklik',
  product_name: 'Aurora ANC',
  price: 240000,
  currency: 'TRY',
  affiliate: 'cashdiff',
  status: 'placed',
  created_at: new Date(T0).toISOString(),
  ...over,
});

test('commission is 4%, rounded down to whole kuruş', () => {
  assert.equal(commissionFor(240000), 9600);
  assert.equal(commissionFor(349999), 13999);
});

test('only CashDiff sales go through the network', () => {
  assert.equal(nextStatus(order({ affiliate: null }), null, T0, WINDOW), null);
  assert.equal(nextStatus(order({ affiliate: 'someone-else' }), null, T0, WINDOW), null);
  assert.equal(nextStatus(order(), null, T0, WINDOW), 'sale_pending');
});

test('pending is confirmed once the return window has passed, or when forced', () => {
  assert.equal(nextStatus(order(), 'sale_pending', T0 + 119_000, WINDOW), null);
  assert.equal(nextStatus(order(), 'sale_pending', T0 + 120_000, WINDOW), 'confirmed');
  assert.equal(nextStatus(order(), 'sale_pending', T0 + 1_000, WINDOW, true), 'confirmed');
});

test('a return reverses a pending commission; undoing it makes it pending again', () => {
  const returned = order({ status: 'returned' });
  assert.equal(nextStatus(returned, 'sale_pending', T0 + 10_000, WINDOW), 'reversed');
  assert.equal(nextStatus(returned, 'sale_pending', T0 + 10_000, WINDOW, true), 'reversed', 'force never confirms a returned order');
  assert.equal(nextStatus(order(), 'reversed', T0 + 20_000, WINDOW), 'sale_pending');
  assert.equal(nextStatus(returned, null, T0, WINDOW), null, 'returned before the network saw it');
});

test('confirmed is final', () => {
  assert.equal(nextStatus(order({ status: 'returned' }), 'confirmed', T0 + 999_000, WINDOW), null);
});

test('latestByOrder reads the append-only log', () => {
  const ev = (status: AffiliateEvent['status'], at: number): AffiliateEvent => ({
    order_ref_hash: 'h',
    store: 'demo',
    sale_amount: 240000,
    commission: 9600,
    status,
    created_at: new Date(T0 + at).toISOString(),
  });
  assert.equal(latestByOrder([ev('confirmed', 2), ev('sale_pending', 1)]).get('h')?.status, 'confirmed');
});
