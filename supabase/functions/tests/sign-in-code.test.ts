import { test } from 'node:test';
import assert from 'node:assert/strict';
import { handle } from '../sign-in-code/handler.ts';

const URL_ = 'https://proj.supabase.co';

function deps(opts: { userOk?: boolean; email?: string | null; linkOk?: boolean; link?: unknown } = {}) {
  const calls: { url: string; auth: string | null; body?: unknown }[] = [];
  const fetch = (async (input: string, init: RequestInit = {}) => {
    const h = new Headers(init.headers);
    calls.push({ url: String(input), auth: h.get('authorization'), body: init.body ? JSON.parse(String(init.body)) : undefined });
    if (String(input).endsWith('/auth/v1/user')) {
      return new Response(JSON.stringify({ id: 'u1', email: opts.email === undefined ? 'a@example.com' : opts.email }), { status: opts.userOk === false ? 401 : 200 });
    }
    if (String(input).endsWith('/auth/v1/admin/generate_link')) {
      return new Response(JSON.stringify(opts.link ?? { email_otp: '12345678', action_link: 'x' }), { status: opts.linkOk === false ? 422 : 200 });
    }
    throw new Error('unexpected ' + input);
  }) as typeof fetch;
  return { calls, d: { supabaseUrl: URL_, anonKey: 'anon', serviceKey: 'service', fetch } };
}

const post = (headers: Record<string, string> = { authorization: 'Bearer user-token' }) => new Request(`${URL_}/functions/v1/sign-in-code`, { method: 'POST', headers });

test('a signed-in user gets a one-time code for their own email', async () => {
  const { calls, d } = deps();
  const res = await handle(post(), d);
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { email: 'a@example.com', code: '12345678' });
  assert.equal(calls[0].auth, 'Bearer user-token', 'user checked with their own token');
  assert.equal(calls[1].auth, 'Bearer service', 'code minted with the service key');
  assert.deepEqual(calls[1].body, { type: 'magiclink', email: 'a@example.com' }, 'only the caller’s email');
  assert.equal(res.headers.get('cache-control'), 'no-store');
});

test('no token or an expired one: 401, and no code is minted', async () => {
  for (const [req, opts] of [[post({}), {}], [post(), { userOk: false }], [post(), { email: null }]] as const) {
    const { calls, d } = deps(opts);
    const res = await handle(req, d);
    assert.equal(res.status, 401);
    assert.equal((await res.json()).error, 'not_signed_in');
    assert.ok(!calls.some((c) => c.url.endsWith('generate_link')));
  }
});

test('the SDK-style nested code is accepted; a missing or odd code is a 502', async () => {
  assert.equal((await (await handle(post(), deps({ link: { properties: { email_otp: '654321' } } }).d)).json()).code, '654321');
  assert.equal((await handle(post(), deps({ link: { action_link: 'x' } }).d)).status, 502);
  assert.equal((await handle(post(), deps({ link: { email_otp: 'abc' } }).d)).status, 502);
  assert.equal((await handle(post(), deps({ linkOk: false }).d)).status, 502);
});

test('CORS preflight and wrong method', async () => {
  const pre = await handle(new Request(`${URL_}/functions/v1/sign-in-code`, { method: 'OPTIONS' }), deps().d);
  assert.equal(pre.status, 204);
  assert.equal(pre.headers.get('access-control-allow-origin'), '*');
  assert.equal((await handle(new Request(`${URL_}/functions/v1/sign-in-code`), deps().d)).status, 405);
});
