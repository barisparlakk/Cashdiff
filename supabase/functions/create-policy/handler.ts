// POST /functions/v1/create-policy (docs/INTERFACES.md §5).
// Checks auth and input, rejects duplicate orders, saves a pending policy_request, answers 202.
// The agent's policy worker (on the Mac) does the price check and the on-chain create_policy.
//
// Uses only web-standard APIs and Supabase REST, so it runs on the Edge runtime (Deno) and in
// Node tests (supabase/functions/tests/) the same way.
import { createHash } from 'node:crypto';
import { normalizeUrl, productHash } from '../_shared/normalize.ts';
import { policyStoreForUrl } from '../_shared/policy-stores.ts';

export type Deps = {
  supabaseUrl: string;
  serviceKey: string;
  anonKey: string;
  demoHosts: string[];
  fetch: typeof fetch;
  now: () => Date;
};

const MAX_PURCHASE_AGE_DAYS = 7;
const CLOCK_SKEW_MS = 5 * 60 * 1000;
const MAX_PRICE_KURUS = 10_000_000_000; // 100 million TL

export const CORS = {
  'Access-Control-Allow-Origin': '*', // bearer-token auth, no cookies
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });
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
  const userId: unknown = (await userRes.json())?.id;
  if (typeof userId !== 'string') return fail(401, 'not_signed_in', 'Sign in again.');

  // 2. Input.
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return fail(400, 'bad_input', 'Body must be JSON.');
  }
  const input = validate(body, deps);
  if ('error' in input) return fail(input.status, input.error, input.message);

  // 3. Payout wallet (set in the extension popup or the web app).
  const wallet = await rest<{ wallet_address: string | null }[]>(deps, `users?select=wallet_address&id=eq.${userId}`);
  const walletAddress = wallet.ok ? wallet.data[0]?.wallet_address : null;
  if (!wallet.ok) return fail(500, 'internal_error', 'Could not read your account.');
  if (!walletAddress) return fail(428, 'wallet_missing', 'Add your Solana wallet address first.');

  // 4. Same order already protected (on-chain mirror) or already requested?
  const orderRefHash = sha256Hex(`${input.store}:${input.orderRef}`);
  const existing = await rest<{ id: string; status: string; user_id: string }[]>(
    deps,
    `policy_requests?select=id,status,user_id&order_ref_hash=eq.${orderRefHash}`,
  );
  if (!existing.ok) return fail(500, 'internal_error', 'Could not check the order.');
  if (existing.data.length > 0) {
    const own = existing.data[0].user_id === userId;
    return json(409, {
      error: 'already_requested',
      message: 'This order is already protected or being checked.',
      ...(own ? { request_id: existing.data[0].id, status: existing.data[0].status } : {}),
    });
  }
  const policy = await rest<unknown[]>(deps, `policies?select=id&order_ref_hash=eq.${orderRefHash}`);
  if (!policy.ok) return fail(500, 'internal_error', 'Could not check the order.');
  if (policy.data.length > 0) return fail(409, 'already_requested', 'This order is already protected.');

  // 5. Save the request for the agent.
  const inserted = await rest<{ id: string; status: string }[]>(deps, 'policy_requests?select=id,status', {
    method: 'POST',
    headers: { Prefer: 'return=representation' },
    body: JSON.stringify({
      user_id: userId,
      store: input.store,
      product_url: input.productUrl,
      product_hash: productHash(input.productUrl),
      order_ref_hash: orderRefHash,
      claimed_price: input.price,
      currency: 'TRY',
      purchased_at: input.purchasedAt,
      wallet_address: walletAddress,
    }),
  });
  if (!inserted.ok) {
    // Two requests for the same order at the same moment: the unique index wins.
    if (inserted.status === 409) return fail(409, 'already_requested', 'This order is already being checked.');
    return fail(500, 'internal_error', 'Could not save the request.');
  }
  return json(202, { request_id: inserted.data[0].id, status: inserted.data[0].status });
}

type Valid = { store: string; productUrl: string; orderRef: string; price: number; purchasedAt: string };
type Invalid = { error: string; status: number; message: string };

function validate(b: Record<string, unknown>, deps: Deps): Valid | Invalid {
  const bad = (message: string): Invalid => ({ error: 'bad_input', status: 400, message });

  if (typeof b.product_url !== 'string' || b.product_url.length > 2048) return bad('product_url is required.');
  let productUrl: string;
  try {
    const u = new URL(b.product_url);
    if (u.protocol !== 'https:' && u.protocol !== 'http:') return bad('product_url must be http(s).');
    productUrl = normalizeUrl(b.product_url);
  } catch {
    return bad('product_url is not a valid URL.');
  }
  const store = policyStoreForUrl(productUrl, deps.demoHosts);
  if (!store) return { error: 'unsupported_store', status: 404, message: 'CashDiff can’t protect purchases from this store yet.' };
  if (b.store !== undefined && b.store !== store) return bad(`store doesn’t match the product URL (expected "${store}").`);

  if (typeof b.order_ref !== 'string' || !/^[A-Za-z0-9._-]{1,100}$/.test(b.order_ref)) return bad('order_ref is required.');
  const price = b.purchase_price;
  if (typeof price !== 'number' || !Number.isSafeInteger(price) || price <= 0 || price > MAX_PRICE_KURUS) {
    return bad('purchase_price must be a positive integer in kuruş.');
  }
  if (b.currency !== undefined && b.currency !== 'TRY') return bad('Only TRY is supported.');

  if (typeof b.purchased_at !== 'string') return bad('purchased_at is required.');
  const t = Date.parse(b.purchased_at);
  const now = deps.now().getTime();
  if (Number.isNaN(t)) return bad('purchased_at must be an ISO date.');
  if (t > now + CLOCK_SKEW_MS) return bad('purchased_at is in the future.');
  if (t < now - MAX_PURCHASE_AGE_DAYS * 86_400_000) return bad(`Only purchases from the last ${MAX_PURCHASE_AGE_DAYS} days can be protected.`);

  return { store, productUrl, orderRef: b.order_ref, price, purchasedAt: new Date(t).toISOString() };
}

function sha256Hex(s: string): string {
  return createHash('sha256').update(s, 'utf8').digest('hex');
}

async function rest<T>(deps: Deps, path: string, init: RequestInit = {}): Promise<{ ok: true; data: T } | { ok: false; status: number }> {
  const res = await deps.fetch(`${deps.supabaseUrl}/rest/v1/${path}`, {
    ...init,
    headers: {
      apikey: deps.serviceKey,
      Authorization: `Bearer ${deps.serviceKey}`,
      'Content-Type': 'application/json',
      ...(init.headers ?? {}),
    },
  });
  if (!res.ok) {
    console.error(`create-policy: ${init.method ?? 'GET'} ${path.split('?')[0]} → ${res.status} ${await res.text()}`);
    return { ok: false, status: res.status };
  }
  const text = await res.text();
  return { ok: true, data: (text ? JSON.parse(text) : null) as T };
}
