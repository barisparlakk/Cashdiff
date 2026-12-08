import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { SupabaseClient } from '@supabase/supabase-js';
import { deadTokens, EXPO_PUSH_URL, formatTl, formatUsdc, refundMessage, sendRefundPush, type Refund } from './push.js';

const T1 = 'ExponentPushToken[aaa]';
const T2 = 'ExponentPushToken[bbb]';
const refund: Refund = { policyId: 'p-1234567890', purchasePrice: 89_900, paidOnPrice: 80_000, amountUsdc: 1_943_210 };

test('formatTl and formatUsdc: the app format, rounded down', () => {
  assert.equal(formatTl(9_900), '₺99,00');
  assert.equal(formatTl(1_299_990), '₺12.999,90');
  assert.equal(formatTl(5), '₺0,05');
  assert.equal(formatUsdc(1_943_210), '1,94');
  assert.equal(formatUsdc(5_000_000), '5,00');
  assert.equal(formatUsdc(9_999), '0,00');
});

test('refundMessage: the §15 text and data', () => {
  assert.deepEqual(refundMessage(T1, refund), {
    to: T1,
    title: 'Fiyat düştü',
    body: '₺99,00 fark, 1,94 USDC cüzdanında',
    data: { type: 'refund', policy_id: 'p-1234567890' },
    sound: 'default',
    priority: 'high',
    channelId: 'default',
  });
});

test('deadTokens: only DeviceNotRegistered, matched by position', () => {
  const msgs = [refundMessage(T1, refund), refundMessage(T2, refund)];
  assert.deepEqual(deadTokens(msgs, [{ status: 'ok', id: 'x' }, { status: 'error', details: { error: 'DeviceNotRegistered' } }]), [T2]);
  assert.deepEqual(deadTokens(msgs, [{ status: 'error', details: { error: 'MessageRateExceeded' } }, { status: 'ok' }]), []);
});

/** A tiny stand-in for the Supabase client: just the calls push.ts makes. */
function fakeDb(opts: { owner?: string | null; tokens?: string[]; tokensError?: string }) {
  const deleted: string[][] = [];
  const db = {
    from(table: string) {
      if (table === 'policies') {
        return { select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: opts.owner ? { user_id: opts.owner } : null, error: null }) }) }) };
      }
      return {
        select: () => ({
          eq: async () =>
            opts.tokensError ? { data: null, error: { message: opts.tokensError } } : { data: (opts.tokens ?? []).map((t) => ({ expo_token: t })), error: null },
        }),
        delete: () => ({
          in: async (_col: string, values: string[]) => {
            deleted.push(values);
            return { error: null };
          },
        }),
      };
    },
  } as unknown as SupabaseClient;
  return { db, deleted };
}

test('sendRefundPush: one request for all phones, dead tokens deleted', async () => {
  const { db, deleted } = fakeDb({ owner: 'u1', tokens: [T1, T2] });
  const calls: { url: string; body: unknown; auth?: string }[] = [];
  const fetch = (async (url: string, init: RequestInit) => {
    calls.push({ url, body: JSON.parse(init.body as string), auth: (init.headers as Record<string, string>).Authorization });
    return new Response(JSON.stringify({ data: [{ status: 'ok', id: '1' }, { status: 'error', details: { error: 'DeviceNotRegistered' } }] }), { status: 200 });
  }) as typeof globalThis.fetch;
  const logs: string[] = [];
  await sendRefundPush(refund, { db, fetch, accessToken: 'tok', log: (m) => logs.push(m) });
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, EXPO_PUSH_URL);
  assert.equal(calls[0].auth, 'Bearer tok');
  assert.deepEqual((calls[0].body as { to: string }[]).map((m) => m.to), [T1, T2]);
  assert.deepEqual(deleted, [[T2]]);
  assert.match(logs.join('\n'), /1\/2 sent, 1 dead token/);
});

test('sendRefundPush: no phones means no request', async () => {
  const { db } = fakeDb({ owner: 'u1', tokens: [] });
  let called = false;
  const fetch = (async () => {
    called = true;
    return new Response('{}');
  }) as unknown as typeof globalThis.fetch;
  await sendRefundPush(refund, { db, fetch, log: () => {} });
  assert.equal(called, false);
});

test('sendRefundPush: never throws, whatever fails', async () => {
  const logs: string[] = [];
  const log = (m: string) => logs.push(m);
  const boom = (async () => {
    throw new Error('network down');
  }) as unknown as typeof globalThis.fetch;
  await sendRefundPush(refund, { db: fakeDb({ owner: 'u1', tokens: [T1] }).db, fetch: boom, log });
  await sendRefundPush(refund, { db: fakeDb({ owner: 'u1', tokensError: 'relation "push_tokens" does not exist' }).db, fetch: boom, log });
  await sendRefundPush(refund, { db: fakeDb({ owner: null }).db, fetch: boom, log });
  const bad = (async () => new Response('Bad gateway', { status: 502 })) as unknown as typeof globalThis.fetch;
  await sendRefundPush(refund, { db: fakeDb({ owner: 'u1', tokens: [T1] }).db, fetch: bad, log });
  assert.equal(logs.length, 4);
  assert.ok(logs.every((l) => l.startsWith('! push')));
});
