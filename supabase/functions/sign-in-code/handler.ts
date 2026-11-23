// POST /functions/v1/sign-in-code (docs/INTERFACES.md §7, sign-in handoff).
// Gives a signed-in user a one-time email code for their own account, so the dashboard and the
// extension can sign each other in without sharing a session (Supabase refresh tokens are
// single-use, so a shared session would get revoked on both sides).
//
// The code comes from Auth's admin "generate link" endpoint, which sends no email. It is
// single-use and expires like any email code. Only the caller's own email is ever used.
//
// Uses only web-standard APIs, so it runs on the Edge runtime (Deno) and in Node tests.

export type Deps = {
  supabaseUrl: string;
  anonKey: string;
  serviceKey: string;
  fetch: typeof fetch;
};

export const CORS = {
  'Access-Control-Allow-Origin': '*', // bearer-token auth, no cookies
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
const fail = (status: number, error: string, message: string) => json(status, { error, message });

export async function handle(req: Request, deps: Deps): Promise<Response> {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
  if (req.method !== 'POST') return fail(405, 'method_not_allowed', 'Use POST.');

  // 1. Who is calling? Supabase Auth validates the user's access token.
  const token = req.headers.get('authorization')?.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!token) return fail(401, 'not_signed_in', 'Sign in first.');
  const userRes = await deps.fetch(`${deps.supabaseUrl}/auth/v1/user`, {
    headers: { apikey: deps.anonKey, Authorization: `Bearer ${token}` },
  });
  if (!userRes.ok) return fail(401, 'not_signed_in', 'Your session expired. Sign in again.');
  const email: unknown = (await userRes.json())?.email;
  if (typeof email !== 'string' || !email.includes('@')) return fail(401, 'not_signed_in', 'Sign in again.');

  // 2. A one-time code for that same email. "magiclink" works for existing users and sends nothing.
  const linkRes = await deps.fetch(`${deps.supabaseUrl}/auth/v1/admin/generate_link`, {
    method: 'POST',
    headers: { apikey: deps.serviceKey, Authorization: `Bearer ${deps.serviceKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ type: 'magiclink', email }),
  });
  if (!linkRes.ok) return fail(502, 'code_failed', 'Could not create a sign-in code. Try again.');
  const link = await linkRes.json().catch(() => null);
  // Auth returns it at the top level; the JS SDK nests it under `properties`. Accept both.
  const code: unknown = link?.email_otp ?? link?.properties?.email_otp;
  if (typeof code !== 'string' || !/^\d{6,10}$/.test(code)) return fail(502, 'code_failed', 'Could not create a sign-in code. Try again.');

  return json(200, { email, code });
}
