// Run: cd extension && node --test tests/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { createApi, ApiError } from '../lib/api.js';
import { isSolanaAddress } from '../lib/wallet.js';
import { formatTry, formatUsdc, newPayouts, payoutLinks, payoutMessage, payoutNotificationId, productLabel, refundLira, saveUrl } from '../lib/payouts.js';
import { answerHandoff } from '../lib/handoff.js';

// ---- wallet ------------------------------------------------------------------------------------

test('isSolanaAddress', () => {
  assert.equal(isSolanaAddress('41bWnXuUpGY6vYEhD9fq4eY1TrpdgUVpLMcDW5CZm9eS'), true); // agent key
  assert.equal(isSolanaAddress('11111111111111111111111111111111'), true); // system program (32 zero bytes)
  assert.equal(isSolanaAddress('TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA'), true);
  assert.equal(isSolanaAddress('0x71C7656EC7ab88b098defB751B7401B5f6d8976F'), false); // Ethereum
  assert.equal(isSolanaAddress('41bWnXuUpGY6vYEhD9fq4eY1TrpdgUVpLMcDW5CZm9eSaaa'), false); // too long
  assert.equal(isSolanaAddress('41bWnXuUpGY6vYEhD9fq4eY1TrpdgUVp'), false); // too short
  assert.equal(isSolanaAddress('41bWnXuUpGY6vYEhD9fq4eY1TrpdgUVpLMcDW5CZm9e0'), false); // "0" isn't base58
  assert.equal(isSolanaAddress(''), false);
  assert.equal(isSolanaAddress(null), false);
});

// ---- order page --------------------------------------------------------------------------------

const { readOrder, kurusFromSchemaPrice } = (() => {
  const ctx = {};
  vm.runInNewContext(readFileSync(new URL('../lib/order.js', import.meta.url), 'utf8'), { globalThis: ctx });
  return ctx.CashDiffOrder;
})();

const ORDER = {
  orderNo: 'DM-0518467954',
  productUrl: 'https://cashdiff-demo-store.vercel.app/products/aurora-anc-kablosuz-kulaklik',
  priceKurus: 240000,
  currency: 'TRY',
  orderedAt: '2026-11-17T09:51:29.852Z',
};

function fakeDoc({ dataset = null, ldJson = [] } = {}) {
  return {
    querySelector: (sel) => (sel === '[data-cashdiff-order]' && dataset ? { dataset } : null),
    querySelectorAll: (sel) => (sel === 'script[type="application/ld+json"]' ? ldJson.map((t) => ({ textContent: t })) : []),
  };
}

const attrs = {
  cashdiffOrder: ORDER.orderNo,
  cashdiffProductUrl: ORDER.productUrl,
  cashdiffPriceKurus: '240000',
  cashdiffCurrency: 'TRY',
  cashdiffOrderedAt: ORDER.orderedAt,
};

const orderLd = JSON.stringify({
  '@context': 'https://schema.org',
  '@type': 'Order',
  orderNumber: ORDER.orderNo,
  orderDate: ORDER.orderedAt,
  acceptedOffer: { '@type': 'Offer', price: '2400.00', priceCurrency: 'TRY', itemOffered: { '@type': 'Product', url: ORDER.productUrl } },
});

test('readOrder: demo-store data attributes', () => {
  assert.deepEqual({ ...readOrder(fakeDoc({ dataset: attrs })) }, ORDER);
});

test('readOrder: falls back to schema.org Order JSON-LD', () => {
  assert.deepEqual({ ...readOrder(fakeDoc({ ldJson: ['{broken', orderLd] })) }, ORDER);
});

test('readOrder: not an order page, or unusable data → null', () => {
  assert.equal(readOrder(fakeDoc()), null);
  assert.equal(readOrder(fakeDoc({ ldJson: [JSON.stringify({ '@type': 'Product', name: 'x' })] })), null);
  assert.equal(readOrder(fakeDoc({ dataset: { ...attrs, cashdiffPriceKurus: '2400.5' } })), null);
  assert.equal(readOrder(fakeDoc({ dataset: { ...attrs, cashdiffCurrency: 'USD' } })), null);
  assert.equal(readOrder(fakeDoc({ dataset: { ...attrs, cashdiffProductUrl: 'javascript:alert(1)' } })), null);
  assert.equal(readOrder(fakeDoc({ dataset: { ...attrs, cashdiffOrder: 'DM 1 <b>' } })), null);
});

test('kurusFromSchemaPrice uses integer math', () => {
  assert.equal(kurusFromSchemaPrice('2400.00'), 240000);
  assert.equal(kurusFromSchemaPrice('1544.79'), 154479);
  assert.equal(kurusFromSchemaPrice('899'), 89900);
  assert.equal(kurusFromSchemaPrice('0.1'), 10);
  assert.ok(Number.isNaN(kurusFromSchemaPrice('1.299,00')));
});

// ---- API client against a fake Supabase ----------------------------------------------------------

const URL_ = 'https://proj.supabase.co';
const T0 = Date.parse('2026-11-17T12:00:00Z');

function fakeBackend() {
  const calls = [];
  const state = { wallet: null, refreshOk: true, nextAccess: 1, sessionRevoked: false };
  const reply = (status, body) => new Response(body === undefined ? '' : JSON.stringify(body), { status });
  const session = () => ({ access_token: `access-${state.nextAccess++}`, refresh_token: 'refresh-1', expires_in: 3600, user: { id: 'user-a', email: 'a@example.com' } });

  const fetch = async (input, init = {}) => {
    const u = new URL(String(input));
    const path = u.pathname + u.search;
    const headers = new Headers(init.headers);
    const body = init.body ? JSON.parse(init.body) : undefined;
    calls.push({ method: init.method ?? 'GET', path, auth: headers.get('authorization'), apikey: headers.get('apikey'), body });

    if (path === '/auth/v1/otp') return reply(200, {});
    if (path === '/auth/v1/verify') return body.token === '123456' ? reply(200, session()) : reply(403, { code: 403, error_code: 'otp_expired', msg: 'Token has expired or is invalid' });
    if (path === '/auth/v1/token?grant_type=refresh_token') return state.refreshOk ? reply(200, session()) : reply(400, { error_code: 'refresh_token_not_found', msg: 'Invalid Refresh Token' });
    if (path === '/auth/v1/logout?scope=local') return reply(204);
    if (u.pathname === '/rest/v1/users' && (init.method ?? 'GET') === 'GET') return reply(200, [{ wallet_address: state.wallet }]);
    if (u.pathname === '/rest/v1/users' && init.method === 'PATCH') {
      state.wallet = body.wallet_address;
      return reply(200, [{ id: 'user-a', wallet_address: state.wallet }]);
    }
    if (path === '/functions/v1/create-policy') {
      if (!state.wallet) return reply(428, { error: 'wallet_missing', message: 'Add your Solana wallet address first.' });
      return reply(202, { request_id: 'req-1', status: 'pending' });
    }
    if (u.pathname === '/rest/v1/policy_requests') return reply(200, [{ id: 'req-1', status: 'pending', reason: null }]);
    if (path === '/functions/v1/sign-in-code' && state.sessionRevoked) return reply(401, { error: 'not_signed_in', message: 'Your session expired. Sign in again.' });
    if (path === '/functions/v1/sign-in-code') return reply(200, { email: 'a@example.com', code: '87654321' });
    if (u.pathname === '/rest/v1/claims') {
      return reply(200, [
        {
          id: 1,
          policy_id: 'pol-1',
          amount_usdc: 1854166,
          tx_signature: 'sig-1',
          created_at: '2026-11-21T11:04:48Z',
          policy: { purchase_price: 129900, product: { title: 'Wave Mini Taşınabilir Bluetooth Hoparlör', url: 'https://demo.cashdiff.com/products/wave-mini-bluetooth-hoparlor' } },
          a: { price: 121000 },
          b: { price: 122000 },
        },
      ]);
    }
    if (u.pathname === '/rest/v1/shadow_purchases' && init.method === 'POST') return reply(201, [{ id: 7, ...body }]);
    throw new Error('unexpected ' + path);
  };
  return { calls, state, fetch };
}

function memoryStorage() {
  const m = new Map();
  return { m, get: async (k) => m.get(k), set: async (k, v) => void m.set(k, v), remove: async (k) => void m.delete(k) };
}

function setup() {
  const backend = fakeBackend();
  const storage = memoryStorage();
  let now = T0;
  const api = createApi({ url: URL_, anonKey: 'anon', fetch: backend.fetch, storage, now: () => now });
  return { api, backend, storage, advance: (s) => (now += s * 1000) };
}

test('sign in with an email code, then a signed-in session', async () => {
  const { api, backend } = setup();
  assert.equal(await api.session(), null);
  await api.sendCode('a@example.com');
  assert.deepEqual(backend.calls[0].body, { email: 'a@example.com', create_user: true });
  await assert.rejects(api.verifyCode('a@example.com', '000000'), (e) => e instanceof ApiError && e.status === 403 && e.code === 'otp_expired');
  const s = await api.verifyCode('a@example.com', '123456');
  assert.equal(s.user.id, 'user-a');
  assert.equal((await api.session()).access_token, s.access_token);
});

test('session refreshes shortly before expiry; a revoked refresh token signs out', async () => {
  const { api, backend, storage, advance } = setup();
  await api.verifyCode('a@example.com', '123456');
  advance(3600 - 30);
  const fresh = await api.session();
  assert.equal(fresh.access_token, 'access-2', 'refreshed');
  advance(3600 - 30);
  backend.state.refreshOk = false;
  assert.equal(await api.session(), null, 'signed out');
  assert.equal(storage.m.size, 0);
});

test('wallet: read, save, and calls use the user token (not the anon key)', async () => {
  const { api, backend } = setup();
  await assert.rejects(api.getWallet(), (e) => e.code === 'not_signed_in');
  await api.verifyCode('a@example.com', '123456');
  assert.equal(await api.getWallet(), null);
  assert.equal(await api.setWallet('41bWnXuUpGY6vYEhD9fq4eY1TrpdgUVpLMcDW5CZm9eS'), '41bWnXuUpGY6vYEhD9fq4eY1TrpdgUVpLMcDW5CZm9eS');
  const patch = backend.calls.find((c) => c.method === 'PATCH');
  assert.equal(patch.path, '/rest/v1/users?id=eq.user-a');
  assert.equal(patch.auth, 'Bearer access-1');
  assert.equal(patch.apikey, 'anon');
});

test('protect: wallet_missing (428), then 202 with the right body', async () => {
  const { api, backend } = setup();
  await api.verifyCode('a@example.com', '123456');
  await assert.rejects(api.protect(ORDER), (e) => e.status === 428 && e.code === 'wallet_missing');
  await api.setWallet('41bWnXuUpGY6vYEhD9fq4eY1TrpdgUVpLMcDW5CZm9eS');
  assert.deepEqual(await api.protect(ORDER), { request_id: 'req-1', status: 'pending' });
  const call = backend.calls.findLast((c) => c.path === '/functions/v1/create-policy');
  assert.deepEqual(call.body, {
    product_url: ORDER.productUrl,
    order_ref: ORDER.orderNo,
    purchase_price: 240000,
    currency: 'TRY',
    purchased_at: ORDER.orderedAt,
  });
  assert.equal(call.auth, 'Bearer access-1');
});

test('request status and sign-out', async () => {
  const { api, storage, backend } = setup();
  await api.verifyCode('a@example.com', '123456');
  assert.equal((await api.requestStatus('req-1')).status, 'pending');
  await api.signOut();
  assert.equal(storage.m.size, 0);
  // Only this session ends, so the dashboard stays signed in (INTERFACES §7).
  assert.ok(backend.calls.some((c) => c.method === 'POST' && c.path === '/auth/v1/logout?scope=local'));
  await assert.rejects(api.recentRequests(), (e) => e.code === 'not_signed_in');
});

test('recordShadow: posts the purchase with the user token and returns the row', async () => {
  const { api, backend } = setup();
  const purchase = { store: 'hepsiburada', product_url: 'https://www.hepsiburada.com/x-p-HB1', title: 'X', paid_price: 118900, page_price: 118900, currency: 'TRY', category: 'A > B', seller: 'S', purchased_on: '2026-11-20' };
  await assert.rejects(api.recordShadow(purchase), (e) => e.code === 'not_signed_in');
  await api.verifyCode('a@example.com', '123456');
  assert.equal((await api.recordShadow(purchase)).id, 7);
  const call = backend.calls.findLast((c) => c.method === 'POST' && c.path.startsWith('/rest/v1/shadow_purchases'));
  assert.deepEqual(call.body, purchase);
  assert.equal(call.auth, 'Bearer access-1');
});

// ---- i18n --------------------------------------------------------------------------------------

const i18n = (() => {
  const ctx = {};
  vm.runInNewContext(readFileSync(new URL('../lib/i18n.js', import.meta.url), 'utf8'), ctx);
  return ctx.CashDiffI18n;
})();

test('i18n: Turkish and English have the same keys, all filled', () => {
  const shape = (o) =>
    Object.entries(o)
      .map(([k, v]) => (v && typeof v === 'object' && !Array.isArray(v) ? `${k}{${shape(v)}}` : Array.isArray(v) ? `${k}[${v.length}]` : k))
      .sort()
      .join(',');
  assert.equal(shape(i18n.STRINGS.tr), shape(i18n.STRINGS.en));
  for (const lang of i18n.LANGS) {
    for (const [k, v] of Object.entries(i18n.STRINGS[lang])) assert.ok(v !== '' && v != null, `${lang}.${k}`);
  }
});

test('i18n: saved choice first, then page or browser language, else Turkish', () => {
  assert.equal(i18n.pickLang('en', 'tr'), 'en');
  assert.equal(i18n.pickLang(undefined, 'en-US'), 'en');
  assert.equal(i18n.pickLang(null, 'de-DE', 'en-GB'), 'en');
  assert.equal(i18n.pickLang('fr', 'de'), 'tr');
  assert.equal(i18n.pickLang(undefined), 'tr');
});

test('i18n: prices in each language', () => {
  assert.equal(i18n.formatTL(215000, 'tr'), '2.150,00 TL');
  assert.equal(i18n.formatTL(215000, 'en'), '2,150.00 TL');
});

// ---- payouts -----------------------------------------------------------------------------------

test('recentClaims: own confirmed claims with the price the payout used', async () => {
  const { api, backend } = setup();
  await api.verifyCode('a@example.com', '123456');
  const [c] = await api.recentClaims();
  assert.deepEqual(c, {
    id: 1,
    policyId: 'pol-1',
    amountUsdc: 1854166,
    txSignature: 'sig-1',
    createdAt: '2026-11-21T11:04:48Z',
    purchasePrice: 129900,
    paidOnPrice: 122000, // the higher of the two attested prices
    title: 'Wave Mini Taşınabilir Bluetooth Hoparlör',
    productUrl: 'https://demo.cashdiff.com/products/wave-mini-bluetooth-hoparlor',
  });
  const call = backend.calls.findLast((x) => x.path.startsWith('/rest/v1/claims'));
  assert.match(call.path, /status=eq\.confirmed/);
  assert.equal(call.auth, 'Bearer access-1');
});

test('newPayouts: the first check only remembers, later checks report new claims once', () => {
  const first = newPayouts([{ id: 1 }], undefined, 'user-a');
  assert.deepEqual(first, { fresh: [], seen: { user: 'user-a', ids: [1] } }, 'no replay of old payouts');
  const second = newPayouts([{ id: 2 }, { id: 1 }], first.seen, 'user-a');
  assert.deepEqual(second.fresh, [{ id: 2 }]);
  assert.deepEqual(newPayouts([{ id: 2 }, { id: 1 }], second.seen, 'user-a').fresh, [], 'not twice');
  assert.deepEqual(newPayouts([{ id: 3 }], second.seen, 'user-b').fresh, [], 'another user starts fresh');
});

test('payout notification text in both languages', () => {
  const claim = { amountUsdc: 1854166, purchasePrice: 129900, paidOnPrice: 121000, title: 'Wave Mini', productUrl: null };
  assert.deepEqual(payoutMessage(claim, i18n.STRINGS.tr, 'tr', i18n.formatTL), {
    title: '💸 1,85 USDC ödendi',
    message: 'Wave Mini fiyatı 89,00 TL düştü. Farkı cüzdanına gönderdik.',
  });
  assert.deepEqual(payoutMessage(claim, i18n.STRINGS.en, 'en', i18n.formatTL), {
    title: "💸 You've been paid 1.85 USDC",
    message: 'The price of Wave Mini dropped 89.00 TL. We sent the difference to your wallet.',
  });
  const unknown = payoutMessage({ ...claim, paidOnPrice: null }, i18n.STRINGS.en, 'en', i18n.formatTL);
  assert.equal(unknown.message, 'The price of Wave Mini dropped. We sent the difference to your wallet.');
});

test('formatUsdc rounds down; productLabel falls back to the URL', () => {
  assert.equal(formatUsdc(1859999, 'en'), '1.85');
  assert.equal(formatUsdc(5000000, 'tr'), '5,00');
  assert.equal(productLabel({ title: null, productUrl: 'https://www.vatanbilgisayar.com/aurora-kulaklik.html' }), 'aurora kulaklik');
});

// ---- sign-in handoff (§7) ---------------------------------------------------------------------------

const SITE = 'https://www.cashdiff.com';

test('signInCode calls the Edge Function with the user token', async () => {
  const { api, backend } = setup();
  await api.verifyCode('a@example.com', '123456');
  assert.deepEqual(await api.signInCode(), { email: 'a@example.com', code: '87654321' });
  const call = backend.calls.findLast((c) => c.path === '/functions/v1/sign-in-code');
  assert.equal(call.method, 'POST');
  assert.equal(call.auth, 'Bearer access-1');
});

test('handoff: only our site may ask', async () => {
  const { api } = setup();
  for (const origin of ['https://evil.example', 'https://cashdiff.com.evil.example', undefined]) {
    assert.deepEqual(await answerHandoff({ type: 'cashdiff/status' }, origin, api), { error: 'forbidden' });
  }
  assert.deepEqual(await answerHandoff({ type: 'cashdiff/status' }, SITE, api), { signedIn: false, email: null });
});

test('handoff: status and a code for the dashboard when the extension is signed in', async () => {
  const { api } = setup();
  assert.deepEqual(await answerHandoff({ type: 'cashdiff/sign-in-code' }, SITE, api), { error: 'not_signed_in' });
  await api.verifyCode('a@example.com', '123456');
  assert.deepEqual(await answerHandoff({ type: 'cashdiff/status' }, SITE, api), { signedIn: true, email: 'a@example.com' });
  assert.deepEqual(await answerHandoff({ type: 'cashdiff/sign-in-code' }, SITE, api), { email: 'a@example.com', code: '87654321' });
});

test('handoff: a session Auth no longer knows is dropped, and the error code comes through', async () => {
  const { api, backend } = setup();
  await api.verifyCode('a@example.com', '123456');
  backend.state.sessionRevoked = true; // e.g. a global sign-out on another side
  assert.deepEqual(await answerHandoff({ type: 'cashdiff/sign-in-code' }, SITE, api), { error: 'not_signed_in' });
  assert.deepEqual(await answerHandoff({ type: 'cashdiff/status' }, SITE, api), { signedIn: false, email: null });
});

test('handoff: the dashboard signs a signed-out extension in, never a signed-in one', async () => {
  const { api } = setup();
  assert.deepEqual(await answerHandoff({ type: 'cashdiff/sign-in', email: 'a@example.com', code: 'abc' }, SITE, api), { ok: false, error: 'bad_input' });
  assert.deepEqual(await answerHandoff({ type: 'cashdiff/sign-in', email: 'a@example.com', code: '000000' }, SITE, api), { error: 'otp_expired' }, 'wrong code');
  assert.deepEqual(await answerHandoff({ type: 'cashdiff/sign-in', email: 'a@example.com', code: '123456' }, SITE, api), { ok: true });
  assert.equal((await api.session()).user.email, 'a@example.com');
  assert.deepEqual(await answerHandoff({ type: 'cashdiff/sign-in', email: 'b@example.com', code: '123456' }, SITE, api), { ok: false, error: 'already_signed_in' });
  assert.deepEqual(await answerHandoff({ type: 'nope' }, SITE, api), { error: 'unknown_message' });
});

// ---- "Save it" link after a payout (docs/INTERFACES.md §15) --------------------------------------

test('refundLira rounds like the dashboard SaveLine', () => {
  // 1.85 USDC at 51.01 TL: 9436.85 kuruş → 9437 → ₺94 in the link.
  assert.deepEqual(refundLira(1_850_000, 5101), { kurus: 9437, amount: 94 });
  assert.deepEqual(refundLira(3_920_000, 5101), { kurus: 19996, amount: 200 });
  assert.equal(refundLira(1_850_000, null), null, 'no rate, no line');
  assert.equal(refundLira(0, 5101), null);
  assert.equal(saveUrl(94), 'https://www.cashdiff.com/app/save?amount=94');
  assert.match(formatTry(9437, 'tr'), /^₺94,37$/);
  assert.match(formatTry(9437, 'en'), /^₺94\.37$/);
});

test('payout notification ids carry the buttons, even after the worker restarts', () => {
  const sig = '5VERv8NMvzbJMEkV8xnrLkEaWRtSz9CosKDYjCJjBRnbJLgp8uirBgmQpjKhoR4tjF3ZpRzrFmBV6UjKdiSZkQUW';
  const both = payoutNotificationId({ id: 7, txSignature: sig }, 94);
  assert.equal(both, `payout:${sig}|94`);
  assert.deepEqual(payoutLinks(both).map((l) => l.kind), ['tx', 'save']);
  assert.equal(payoutLinks(both)[1].url, 'https://www.cashdiff.com/app/save?amount=94');
  assert.deepEqual(payoutLinks(payoutNotificationId({ id: 7, txSignature: null }, 94)).map((l) => l.kind), ['save'], 'no tx: Save it is button 0');
  assert.deepEqual(payoutLinks(payoutNotificationId({ id: 7, txSignature: sig })).map((l) => l.kind), ['tx'], 'no rate: no Save it');
  assert.deepEqual(payoutLinks(`payout:${sig}`).map((l) => l.kind), ['tx'], 'ids from before this change still work');
  assert.deepEqual(payoutLinks('payout:7'), []);
  assert.deepEqual(payoutLinks('other:1|5'), []);
});

test('poolRate reads the latest posted rate, null when unreadable', async () => {
  const urls = [];
  const fake = (rows, ok = true) => async (url) => (urls.push(url), new Response(JSON.stringify(rows), { status: ok ? 200 : 500 }));
  const storage = { get: async () => null, set: async () => {}, remove: async () => {} };
  assert.equal(await createApi({ url: 'https://x', anonKey: 'k', fetch: fake([{ kurus_per_usdc: 5101 }]), storage }).poolRate(), 5101);
  assert.match(urls[0], /fx_rates\?.*posted=eq\.true.*order=observed_at\.desc&limit=1/);
  assert.equal(await createApi({ url: 'https://x', anonKey: 'k', fetch: fake([]), storage }).poolRate(), null);
  assert.equal(await createApi({ url: 'https://x', anonKey: 'k', fetch: fake({ message: 'x' }, false), storage }).poolRate(), null);
});

