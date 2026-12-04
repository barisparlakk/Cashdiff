// CashDiff backend client: Supabase Auth (email code), our users row, create-policy, policy_requests.
// Plain fetch, no SDK, so the extension needs no build step. Contract: docs/INTERFACES.md §5–§7.

const SESSION_KEY = 'session';
const REFRESH_MARGIN_S = 60;

export class ApiError extends Error {
  constructor(status, code, message, body) {
    super(message);
    this.status = status;
    this.code = code;
    this.body = body;
  }
}

/**
 * @param {{ url: string, anonKey: string, fetch: typeof fetch, storage: { get(k): Promise<any>, set(k, v): Promise<void>, remove(k): Promise<void> }, now?: () => number }} deps
 */
export function createApi({ url, anonKey, fetch, storage, now = () => Date.now() }) {
  const nowS = () => Math.floor(now() / 1000);

  async function call(path, { method = 'GET', body, token, headers = {} } = {}) {
    const res = await fetch(`${url}${path}`, {
      method,
      headers: {
        apikey: anonKey,
        Authorization: `Bearer ${token ?? anonKey}`,
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...headers,
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    const text = await res.text();
    let data = null;
    try {
      data = text ? JSON.parse(text) : null;
    } catch {
      data = { message: text };
    }
    if (!res.ok) {
      const code = data?.error ?? data?.error_code ?? data?.code ?? 'http_' + res.status;
      const message = data?.message ?? data?.msg ?? data?.error_description ?? `HTTP ${res.status}`;
      throw new ApiError(res.status, String(code), String(message), data);
    }
    return { status: res.status, data };
  }

  function toSession(d) {
    return {
      access_token: d.access_token,
      refresh_token: d.refresh_token,
      expires_at: d.expires_at ?? nowS() + (d.expires_in ?? 3600),
      user: { id: d.user?.id, email: d.user?.email },
    };
  }

  /** The current session, refreshed if it expires within a minute. null when signed out. */
  async function session() {
    const s = await storage.get(SESSION_KEY);
    if (!s?.access_token) return null;
    if (s.expires_at - nowS() > REFRESH_MARGIN_S) return s;
    try {
      const { data } = await call('/auth/v1/token?grant_type=refresh_token', { method: 'POST', body: { refresh_token: s.refresh_token } });
      const fresh = toSession(data);
      await storage.set(SESSION_KEY, fresh);
      return fresh;
    } catch (e) {
      if (e instanceof ApiError && e.status >= 400 && e.status < 500) {
        await storage.remove(SESSION_KEY); // refresh token revoked or expired: sign in again
        return null;
      }
      throw e; // network trouble: keep the session, try again later
    }
  }

  async function requireSession() {
    const s = await session();
    if (!s) throw new ApiError(401, 'not_signed_in', 'Sign in first.');
    return s;
  }

  return {
    session,

    async sendCode(email) {
      await call('/auth/v1/otp', { method: 'POST', body: { email, create_user: true } });
    },

    async verifyCode(email, code) {
      const { data } = await call('/auth/v1/verify', { method: 'POST', body: { type: 'email', email, token: code } });
      const s = toSession(data);
      await storage.set(SESSION_KEY, s);
      return s;
    },

    async signOut() {
      const s = await storage.get(SESSION_KEY);
      await storage.remove(SESSION_KEY);
      // scope=local ends only this session. The default (global) would sign the dashboard out too (INTERFACES §7).
      if (s?.access_token) await call('/auth/v1/logout?scope=local', { method: 'POST', token: s.access_token }).catch(() => {});
    },

    async getWallet() {
      const s = await requireSession();
      const { data } = await call(`/rest/v1/users?select=wallet_address&id=eq.${s.user.id}`, { token: s.access_token });
      return data?.[0]?.wallet_address ?? null;
    },

    async setWallet(address) {
      const s = await requireSession();
      const { data } = await call(`/rest/v1/users?id=eq.${s.user.id}`, {
        method: 'PATCH',
        token: s.access_token,
        body: { wallet_address: address },
        headers: { Prefer: 'return=representation' },
      });
      if (!Array.isArray(data) || data.length !== 1) throw new ApiError(500, 'wallet_not_saved', 'Could not save the wallet.');
      return data[0].wallet_address;
    },

    /** POST create-policy. Resolves with { request_id, status } (202) or throws ApiError (409 carries request_id). */
    async protect(order) {
      const s = await requireSession();
      const { data } = await call('/functions/v1/create-policy', {
        method: 'POST',
        token: s.access_token,
        body: {
          product_url: order.productUrl,
          order_ref: order.orderNo,
          purchase_price: order.priceKurus,
          currency: order.currency,
          purchased_at: order.orderedAt,
        },
      });
      return data;
    },

    async requestStatus(requestId) {
      const s = await requireSession();
      const { data } = await call(
        `/rest/v1/policy_requests?select=id,status,reason,observed_price,claimed_price,policy_pubkey,tx_signature&id=eq.${encodeURIComponent(requestId)}`,
        { token: s.access_token },
      );
      return data?.[0] ?? null;
    },

    /** §7 sign-in handoff: a one-time email code for this user's own account ({ email, code }). */
    async signInCode() {
      const s = await requireSession();
      try {
        const { data } = await call('/functions/v1/sign-in-code', { method: 'POST', token: s.access_token });
        return data;
      } catch (e) {
        // Auth no longer knows this session (signed out elsewhere with scope global, say). REST would
        // keep accepting the token until it expires, so drop it now and show the sign-in form.
        if (e instanceof ApiError && e.status === 401) await storage.remove(SESSION_KEY);
        throw e;
      }
    },

    /** Shadow mode (§10): record a real-store purchase the user says they made. Returns the row. */
    async recordShadow(purchase) {
      const s = await requireSession();
      const { data } = await call('/rest/v1/shadow_purchases?select=id,store,title,page_price,created_at', {
        method: 'POST',
        token: s.access_token,
        body: purchase,
        headers: { Prefer: 'return=representation' },
      });
      return data?.[0] ?? null;
    },

    async recentRequests(limit = 5) {
      const s = await requireSession();
      const { data } = await call(
        `/rest/v1/policy_requests?select=id,status,reason,store,product_url,claimed_price,created_at,policy_id&order=created_at.desc&limit=${limit}`,
        { token: s.access_token },
      );
      return data ?? [];
    },

    /**
     * The TRY→USDC rate the pool holds: the latest rate the agent posted on-chain (fx_rates is
     * public, §11). kuruş per USDC, or null if there is none or it can't be read.
     */
    async poolRate() {
      try {
        const { data } = await call('/rest/v1/fx_rates?select=kurus_per_usdc&posted=eq.true&kurus_per_usdc=not.is.null&order=observed_at.desc&limit=1');
        const k = Number(data?.[0]?.kurus_per_usdc);
        return k > 0 ? k : null;
      } catch {
        return null;
      }
    },

    /**
     * The user's confirmed payouts, newest first (RLS: own claims only; attestations and products
     * are public). paidOnPrice is the higher of the two attested prices, the one the payout used.
     */
    async recentClaims(limit = 10) {
      const s = await requireSession();
      const { data } = await call(
        `/rest/v1/claims?select=id,policy_id,amount_usdc,tx_signature,created_at,policy:policies(purchase_price,product:products(title,url)),a:attestation_a(price),b:attestation_b(price)&status=eq.confirmed&order=created_at.desc&limit=${limit}`,
        { token: s.access_token },
      );
      return (data ?? []).map((c) => ({
        id: c.id,
        policyId: c.policy_id,
        amountUsdc: Number(c.amount_usdc),
        txSignature: c.tx_signature,
        createdAt: c.created_at,
        purchasePrice: c.policy?.purchase_price ?? null,
        paidOnPrice: c.a && c.b ? Math.max(c.a.price, c.b.price) : null,
        title: c.policy?.product?.title ?? null,
        productUrl: c.policy?.product?.url ?? null,
      }));
    },
  };
}
