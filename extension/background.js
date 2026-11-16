// Service worker. Holds the session and talks to the backend for the content script,
// so the page itself never sees tokens.
import { SUPABASE_URL, SUPABASE_ANON_KEY } from './config.js';
import { createApi, ApiError } from './lib/api.js';

const storage = {
  get: async (k) => (await chrome.storage.local.get(k))[k],
  set: (k, v) => chrome.storage.local.set({ [k]: v }),
  remove: (k) => chrome.storage.local.remove(k),
};
const api = createApi({ url: SUPABASE_URL, anonKey: SUPABASE_ANON_KEY, fetch: (...a) => fetch(...a), storage });

const handlers = {
  async state() {
    const s = await api.session();
    if (!s) return { signedIn: false };
    return { signedIn: true, email: s.user.email, wallet: await api.getWallet() };
  },
  async protect({ order }) {
    return api.protect(order);
  },
  async requestStatus({ requestId }) {
    return api.requestStatus(requestId);
  },
};

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  // Only our own content scripts and pages may ask.
  if (sender.id !== chrome.runtime.id || !handlers[msg?.type]) return false;
  handlers[msg.type](msg)
    .then((data) => sendResponse({ ok: true, data }))
    .catch((e) =>
      sendResponse({
        ok: false,
        status: e instanceof ApiError ? e.status : 0,
        error: e instanceof ApiError ? e.code : 'network_error',
        body: e instanceof ApiError ? e.body : null,
      }),
    );
  return true; // async response
});
