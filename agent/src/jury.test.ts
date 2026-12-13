import { test } from 'node:test';
import assert from 'node:assert/strict';
import { JuryMode, juryActions, juryPrice, slugFromUrl, type DemoProduct, type JuryPolicy } from './jury.js';

const NOW = Date.parse('2026-12-14T12:00:00Z');
const ago = (s: number) => NOW - s * 1000;
const volt: DemoProduct = { id: 'p1', slug: 'volt-powerbank', price: 80_000, basePrice: 80_000 };
const pol = (o: Partial<JuryPolicy> = {}): JuryPolicy => ({ slug: 'volt-powerbank', purchasePrice: 80_000, createdMs: ago(90), status: 'active', ...o });

test('juryPrice: 90% of the price paid, down to 10 TL, never below 30% of the start', () => {
  assert.equal(juryPrice(80_000, 80_000), 72_000);
  assert.equal(juryPrice(79_990, 80_000), 71_000);
  assert.equal(juryPrice(5_000, 80_000), 24_000);
});

test('slugFromUrl reads /products/<slug>', () => {
  assert.equal(slugFromUrl('https://demo.cashdiff.com/products/volt-powerbank'), 'volt-powerbank');
  assert.equal(slugFromUrl('https://demo.cashdiff.com/orders/123'), null);
  assert.equal(slugFromUrl('not a url'), null);
});

test('drops the price once a policy has been active for a minute', () => {
  assert.deepEqual(juryActions([pol()], [volt], NOW), [{ productId: 'p1', slug: 'volt-powerbank', price: 72_000, why: 'drop' }]);
  assert.deepEqual(juryActions([pol({ createdMs: ago(30) })], [volt], NOW), [], 'too soon');
  assert.deepEqual(juryActions([pol({ createdMs: ago(31 * 60) })], [volt], NOW), [], 'out of the window');
  assert.deepEqual(juryActions([pol()], [{ ...volt, price: 72_000 }], NOW), [], 'already down');
});

test('a policy bought during a drop gets its own, lower drop', () => {
  const a = juryActions([pol(), pol({ purchasePrice: 72_000 })], [{ ...volt, price: 72_000 }], NOW);
  assert.deepEqual(a, [{ productId: 'p1', slug: 'volt-powerbank', price: 64_000, why: 'drop' }]);
});

test('restores a price it set once nobody waits, never a hand-set one', () => {
  const paid = pol({ status: 'paid' });
  assert.deepEqual(juryActions([paid], [{ ...volt, price: 72_000 }], NOW), [{ productId: 'p1', slug: 'volt-powerbank', price: 80_000, why: 'restore' }]);
  assert.deepEqual(juryActions([paid], [{ ...volt, price: 70_000 }], NOW), [], 'the admin set 700 TL by hand');
  assert.deepEqual(juryActions([paid, pol({ createdMs: ago(10) })], [{ ...volt, price: 72_000 }], NOW), [], 'a new policy is about to need the drop');
  assert.deepEqual(juryActions([paid], [volt], NOW), [], 'already at the start');
});

test('other products are left alone', () => {
  const other: DemoProduct = { id: 'p2', slug: 'other', price: 50_000, basePrice: 60_000 };
  assert.deepEqual(juryActions([pol()], [volt, other], NOW).map((a) => a.slug), ['volt-powerbank']);
});

test('fromEnv is off unless JURY_MODE=1', () => {
  assert.equal(JuryMode.fromEnv({} as any, {}), null);
  assert.equal(JuryMode.fromEnv({} as any, { JURY_MODE: '0' }), null);
  assert.match(JuryMode.fromEnv({} as any, { JURY_MODE: '1', JURY_DROP_AFTER_SECS: '45' })!.settings, /drop after 45s, window 30 min/);
});

test('JuryMode.tick lowers the demo price through Supabase', async () => {
  const updates: any[] = [];
  const q = (rows: any[]) => {
    const b: any = { select: () => b, eq: () => b, gte: () => b, then: (r: any) => r({ data: rows, error: null }) };
    return b;
  };
  const db = {
    from: (t: string) =>
      t === 'policies'
        ? q([{ purchase_price: 80_000, created_at: new Date(ago(90)).toISOString(), status: 'active', products: { url: 'https://demo.cashdiff.com/products/volt-powerbank' } }])
        : { ...q([{ id: 'p1', slug: 'volt-powerbank', price: 80_000, base_price: 80_000 }]), update: (v: any) => ({ eq: async (_c: string, id: string) => (updates.push({ id, ...v }), { error: null }) }) },
  } as any;
  await new JuryMode(db, () => {}).tick(NOW);
  assert.equal(updates.length, 1);
  assert.equal(updates[0].price, 72_000);
});
