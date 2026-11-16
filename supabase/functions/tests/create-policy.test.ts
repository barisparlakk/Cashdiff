// create-policy handler against an in-memory fake of Supabase Auth + PostgREST.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { handle, type Deps } from '../create-policy/handler.ts';
import { normalizeUrl, productHash } from '../../../agent/src/normalize.ts';

const NOW = new Date('2026-11-17T12:00:00Z');
const WALLET = '41bWnXuUpGY6vYEhD9fq4eY1TrpdgUVpLMcDW5CZm9eS';
const PRODUCT = 'https://cashdiff-demo-store.vercel.app/products/aurora-anc-kablosuz-kulaklik';
const sha = (s: string) => createHash('sha256').update(s).digest('hex');

type Row = Record<string, any>;

function fakeSupabase() {
  const db = {
    tokens: new Map<string, string>([['tok-a', 'user-a'], ['tok-b', 'user-b'], ['tok-c', 'user-c']]),
    users: [{ id: 'user-a', wallet_address: WALLET }, { id: 'user-b', wallet_address: WALLET }, { id: 'user-c', wallet_address: null }] as Row[],
    policy_requests: [] as Row[],
    policies: [] as Row[],
    failInsertWith: 0,
  };
  const reply = (status: number, body?: unknown) => new Response(body === undefined ? '' : JSON.stringify(body), { status });

  const fakeFetch = (async (input: RequestInfo | URL, init: RequestInit = {}) => {
    const url = new URL(String(input));
    const headers = new Headers(init.headers);
    if (url.pathname === '/auth/v1/user') {
      const id = db.tokens.get(headers.get('authorization')?.replace('Bearer ', '') ?? '');
      return id ? reply(200, { id }) : reply(401, { msg: 'invalid JWT' });
    }
    assert.equal(headers.get('authorization'), 'Bearer service-key', 'REST must use the service key');
    const table = url.pathname.replace('/rest/v1/', '') as 'users' | 'policy_requests' | 'policies';
    if ((init.method ?? 'GET') === 'GET') {
      const filters = [...url.searchParams].filter(([k]) => k !== 'select');
      return reply(200, db[table].filter((r) => filters.every(([k, v]) => String(r[k]) === v.replace(/^eq\./, ''))));
    }
    if (init.method === 'POST' && table === 'policy_requests') {
      if (db.failInsertWith) return reply(db.failInsertWith, { code: '23505' });
      const row = JSON.parse(String(init.body));
      if (db.policy_requests.some((r) => r.order_ref_hash === row.order_ref_hash)) return reply(409, { code: '23505' });
      const saved = { id: `req-${db.policy_requests.length + 1}`, status: 'pending', ...row };
      db.policy_requests.push(saved);
      return reply(201, [saved]);
    }
    throw new Error(`unexpected ${init.method} ${url}`);
  }) as typeof fetch;

  const deps: Deps = { supabaseUrl: 'https://proj.supabase.co', serviceKey: 'service-key', anonKey: 'anon-key', demoHosts: [], fetch: fakeFetch, now: () => NOW };
  return { db, deps };
}

const body = (over: Row = {}) => ({
  store: 'demo',
  product_url: `${PRODUCT}?aff=cashdiff`,
  order_ref: 'DM-0518467954',
  purchase_price: 240000,
  currency: 'TRY',
  purchased_at: '2026-11-17T11:55:00Z',
  ...over,
});

async function call(deps: Deps, opts: { token?: string | null; method?: string; payload?: unknown; raw?: string } = {}) {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (opts.token !== null) headers.Authorization = `Bearer ${opts.token ?? 'tok-a'}`;
  const res = await handle(
    new Request('https://proj.supabase.co/functions/v1/create-policy', {
      method: opts.method ?? 'POST',
      headers,
      body: (opts.method ?? 'POST') === 'POST' ? (opts.raw ?? JSON.stringify(opts.payload ?? body())) : undefined,
    }),
    deps,
  );
  const text = await res.text();
  return { status: res.status, json: text ? JSON.parse(text) : null, headers: res.headers };
}

test('accepts a demo-store purchase: 202 and a pending request with normalized, hashed fields', async () => {
  const { db, deps } = fakeSupabase();
  const r = await call(deps);
  assert.equal(r.status, 202);
  assert.deepEqual(r.json, { request_id: 'req-1', status: 'pending' });
  assert.equal(r.headers.get('access-control-allow-origin'), '*');

  const row = db.policy_requests[0];
  assert.equal(row.user_id, 'user-a');
  assert.equal(row.store, 'demo');
  assert.equal(row.product_url, PRODUCT, 'query string stripped');
  assert.equal(row.product_hash, productHash(normalizeUrl(PRODUCT)), 'same hash as the agent');
  assert.equal(row.order_ref_hash, sha('demo:DM-0518467954'));
  assert.equal(row.claimed_price, 240000);
  assert.equal(row.wallet_address, WALLET);
  assert.equal(row.purchased_at, '2026-11-17T11:55:00.000Z');
  assert.ok(!JSON.stringify(row).includes('DM-0518467954'), 'raw order id is not stored');
});

test('store is derived from the URL: Vatan works, Trendyol and Hepsiburada are unsupported', async () => {
  const { deps } = fakeSupabase();
  assert.equal((await call(deps, { payload: body({ store: undefined, product_url: 'https://www.vatanbilgisayar.com/iphone-15-akilli-telefon.html', order_ref: 'V1' }) })).status, 202);
  for (const url of ['https://www.trendyol.com/apple/x-p-1', 'https://www.hepsiburada.com/x-p-HB1']) {
    const r = await call(deps, { payload: body({ store: undefined, product_url: url }) });
    assert.equal(r.status, 404, url);
    assert.equal(r.json.error, 'unsupported_store');
  }
  const mismatch = await call(deps, { payload: body({ store: 'vatan' }) });
  assert.equal(mismatch.status, 400);
});

test('extra demo hosts (e.g. localhost for local development)', async () => {
  const { deps } = fakeSupabase();
  const local = body({ product_url: 'http://localhost:3001/products/aurora-anc-kablosuz-kulaklik' });
  assert.equal((await call(deps, { payload: local })).status, 404);
  assert.equal((await call({ ...deps, demoHosts: ['localhost'] }, { payload: local })).status, 202);
});

test('auth: missing or invalid token → 401, nothing saved', async () => {
  const { db, deps } = fakeSupabase();
  assert.equal((await call(deps, { token: null })).status, 401);
  assert.equal((await call(deps, { token: 'forged' })).status, 401);
  assert.equal(db.policy_requests.length, 0);
});

test('no wallet saved yet → 428 wallet_missing', async () => {
  const { db, deps } = fakeSupabase();
  const r = await call(deps, { token: 'tok-c' });
  assert.equal(r.status, 428);
  assert.equal(r.json.error, 'wallet_missing');
  assert.equal(db.policy_requests.length, 0);
});

test('bad input → 400', async () => {
  const { deps } = fakeSupabase();
  const cases: [string, Row | string][] = [
    ['float price', body({ purchase_price: 2400.5 })],
    ['string price', body({ purchase_price: '240000' })],
    ['zero price', body({ purchase_price: 0 })],
    ['USD', body({ currency: 'USD' })],
    ['missing order', body({ order_ref: undefined })],
    ['weird order ref', body({ order_ref: 'DM 1; drop table' })],
    ['not a URL', body({ product_url: 'kulaklik' })],
    ['javascript URL', body({ product_url: 'javascript:alert(1)' })],
    ['future purchase', body({ purchased_at: '2026-11-17T13:00:00Z' })],
    ['8 days old', body({ purchased_at: '2026-11-09T11:00:00Z' })],
    ['bad date', body({ purchased_at: 'dün' })],
    ['not JSON', '{oops'],
  ];
  for (const [name, payload] of cases) {
    const r = typeof payload === 'string' ? await call(deps, { raw: payload }) : await call(deps, { payload });
    assert.equal(r.status, 400, name);
    assert.equal(r.json.error, 'bad_input', name);
  }
});

test('duplicates → 409; only the owner learns the existing request id', async () => {
  const { db, deps } = fakeSupabase();
  await call(deps);
  const again = await call(deps);
  assert.equal(again.status, 409);
  assert.deepEqual([again.json.request_id, again.json.status], ['req-1', 'pending']);

  const other = await call(deps, { token: 'tok-b' });
  assert.equal(other.status, 409);
  assert.equal(other.json.request_id, undefined);

  db.policies.push({ id: 'pol-1', order_ref_hash: sha('demo:DM-2') });
  assert.equal((await call(deps, { payload: body({ order_ref: 'DM-2' }) })).status, 409, 'already a policy');

  db.failInsertWith = 409;
  assert.equal((await call(deps, { payload: body({ order_ref: 'DM-3' }) })).status, 409, 'race on the unique index');
  assert.equal(db.policy_requests.length, 1);
});

test('database errors → 500 without details', async () => {
  const { db, deps } = fakeSupabase();
  db.failInsertWith = 500;
  const r = await call(deps);
  assert.equal(r.status, 500);
  assert.equal(r.json.error, 'internal_error');
});

test('CORS preflight and wrong method', async () => {
  const { deps } = fakeSupabase();
  const pre = await call(deps, { method: 'OPTIONS', token: null });
  assert.equal(pre.status, 204);
  assert.match(pre.headers.get('access-control-allow-headers') ?? '', /authorization/);
  assert.equal((await call(deps, { method: 'GET' })).status, 405);
});
