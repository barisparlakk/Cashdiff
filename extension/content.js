// Runs only on order confirmation pages of supported stores (see manifest "matches").
// Shows a small CashDiff card; nothing is sent until the user clicks the button.
(function () {
  const order = globalThis.CashDiffOrder?.readOrder(document);
  const i18n = globalThis.CashDiffI18n; // lib/i18n.js
  if (!order || !i18n || document.getElementById('cashdiff-root')) return;

  const POLL_MS = 5000;
  const POLL_FOR_MS = 2 * 60 * 1000;

  // Language: the choice saved in the popup, else the store page's language, else the browser's.
  let lang = i18n.pickLang(null, document.documentElement.lang, navigator.language);
  let t = i18n.STRINGS[lang];

  // What the card shows; render() turns it into text in the current language.
  // phase: idle | sending | pending | accepted | rejected | error
  const state = { phase: 'idle', reason: null, error: null, errorText: null };

  loadBrandFont();

  // ---- UI (shadow DOM so the store's CSS can't touch it) ----
  const host = document.createElement('div');
  host.id = 'cashdiff-root';
  const root = host.attachShadow({ mode: 'closed' });
  root.innerHTML = `
    <style>
      :host { all: initial !important; }
      [hidden] { display: none !important; }
      .card {
        position: fixed; right: 20px; bottom: 20px; z-index: 2147483647; box-sizing: border-box;
        width: min(360px, calc(100vw - 32px)); max-height: calc(100vh - 40px); overflow: auto;
        background: #fff; color: #0f1b2d; border: 1px solid #d6dbe1; border-radius: 10px; padding: 8px 20px 18px;
        box-shadow: 0 16px 40px rgba(15, 27, 45, .18); color-scheme: light;
        font: 400 14px/1.45 'CashDiff Sans', system-ui, sans-serif; letter-spacing: normal; word-spacing: normal;
        text-align: left; text-transform: none; text-indent: 0; white-space: normal; direction: ltr; cursor: auto;
        -webkit-font-smoothing: antialiased;
        animation: in .3s cubic-bezier(.2, .8, .3, 1) both;
      }
      @keyframes in { from { opacity: 0; transform: translateY(12px); } }
      @media (prefers-reduced-motion: reduce) { .card { animation: none; } .dot.active { animation: none !important; } }
      .head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 6px; }
      .wordmark { font-family: 'CashDiff Outfit', system-ui, sans-serif; font-weight: 700; font-size: 20px; letter-spacing: -0.03em; line-height: 1; }
      .drop-i { position: relative; display: inline-block; letter-spacing: 0; margin-right: -0.03em; }
      .drop-i::after { content: ''; position: absolute; left: calc(50% + .025em); top: .13em; transform: translateX(-50%);
        width: .17em; height: .13em; background: #e0a400; clip-path: polygon(0 0, 100% 0, 50% 100%); }
      .close { all: unset; box-sizing: border-box; cursor: pointer; width: 44px; height: 44px; margin-right: -12px; display: grid; place-items: center;
        color: #4a586b; font-size: 24px; line-height: 1; border-radius: 10px; }
      .close:hover { color: #0f1b2d; background: #edf0f3; }
      .close:focus-visible, .btn:focus-visible { outline: 3px solid #1b5fd0; outline-offset: 2px; }
      h2 { margin: 0 0 6px; font-size: 24px; font-weight: 500; letter-spacing: -0.025em; line-height: 1.15; }
      p { margin: 0 0 14px; color: #4a586b; }
      .facts { margin-bottom: 14px; border-bottom: 1px solid #d6dbe1; }
      .facts div { display: flex; justify-content: space-between; align-items: baseline; gap: 12px; padding: 10px 0; border-top: 1px solid #d6dbe1; }
      .facts span { color: #4a586b; }
      .facts strong { font-size: 15px; font-weight: 600; }
      .btn { all: unset; box-sizing: border-box; display: block; width: 100%; min-height: 50px; padding: 13px 12px; text-align: center; cursor: pointer;
        background: #0f1b2d; color: #fff; font-weight: 600; font-size: 15px; line-height: 24px; border-radius: 10px; transition: background .15s; }
      .btn:hover:not([disabled]) { background: #1e2d45; }
      .btn[disabled] { cursor: default; background: #edf0f3; color: #4a586b; }
      .btn.done { color: #0f1b2d; }
      .btn.failed { color: #b3261e; }
      .track { list-style: none; margin: 16px 0 0; padding: 0; display: flex; align-items: flex-start; }
      .track li { flex: 1; display: grid; justify-items: center; gap: 7px; font-size: 12px; color: #4a586b; text-align: center; position: relative; }
      .track li + li::before { content: ''; position: absolute; top: 4px; right: 50%; width: 100%; height: 2px; background: #d6dbe1; }
      .track li.done + li::before, .track li.done + li.done::before { background: #0f1b2d; }
      .dot { width: 10px; height: 10px; border-radius: 50%; background: #d6dbe1; position: relative; z-index: 1; }
      .done .dot, .dot.active { background: #0f1b2d; }
      .done { color: #0f1b2d; }
      .dot.active { animation: pulse 1.2s ease-in-out infinite; box-shadow: 0 0 0 4px #dfe3e7; }
      @keyframes pulse { 50% { box-shadow: 0 0 0 7px #edf0f3; } }
      .track.ok li:last-child .dot { background: #1f8a5b; }
      .track.bad li:last-child .dot { background: #b3261e; }
      .status { margin-top: 14px; }
      .status:empty { display: none; }
      .ok { font-weight: 500; }
      .err { color: #b3261e; }
      .small { font-size: 12px; color: #4a586b; margin-top: 12px; }
    </style>
    <div class="card" role="dialog">
      <div class="head">
        <span class="wordmark" role="img" aria-label="CashDiff" translate="no"><span aria-hidden="true">cashd<span class="drop-i">ı</span>ff</span></span>
        <button class="close">×</button>
      </div>
      <h2 data-t="cardTitle"></h2>
      <p data-t="cardBody"></p>
      <div class="facts">
        <div><span data-t="cardPaid"></span><strong class="price"></strong></div>
        <div><span data-t="cardWindow"></span><strong data-t="cardDays"></strong></div>
      </div>
      <button class="btn"></button>
      <ol class="track" hidden><li><span class="dot"></span><span></span></li><li><span class="dot"></span><span></span></li><li><span class="dot"></span><span></span></li></ol>
      <div class="status" role="status" aria-live="polite"></div>
      <div class="small" data-t="privacy"></div>
    </div>`;
  const $ = (sel) => root.querySelector(sel);
  const btn = $('.btn');
  $('.close').addEventListener('click', () => host.remove());
  document.documentElement.appendChild(host);

  function render() {
    $('.card').setAttribute('aria-label', t.cardTitle);
    $('.close').setAttribute('aria-label', t.close);
    for (const el of root.querySelectorAll('[data-t]')) el.textContent = t[el.dataset.t];
    $('.price').textContent = i18n.formatTL(order.priceKurus, lang);

    const p = state.phase;
    btn.disabled = p !== 'idle' && p !== 'error';
    btn.className = 'btn' + (p === 'accepted' ? ' done' : p === 'rejected' ? ' failed' : '');
    btn.textContent = { sending: t.sending, pending: t.checking, accepted: t.protectedBtn, rejected: t.notProtected }[p] ?? t.protect;

    // Progress: sent → price check → protected.
    const track = $('.track');
    track.hidden = p === 'idle' || p === 'error';
    track.className = 'track' + (p === 'accepted' ? ' ok' : p === 'rejected' ? ' bad' : '');
    const steps = [...track.children];
    const reached = { sending: 0, pending: 1, accepted: 3, rejected: 2 }[p] ?? 0;
    steps.forEach((li, i) => {
      li.lastChild.textContent = p === 'rejected' && i === 2 ? t.notProtected : t.track[i];
      li.className = i < reached || (p === 'rejected' && i === 2) ? 'done' : '';
      li.firstChild.className = 'dot' + (i === reached && (p === 'sending' || p === 'pending') ? ' active' : '');
    });

    const [text, cls] =
      p === 'pending' ? [t.pendingMsg, '']
      : p === 'accepted' ? [t.acceptedMsg, 'ok']
      : p === 'rejected' ? [t.reasons[state.reason] ?? t.rejectedMsg, 'err']
      : p === 'error' ? [state.errorText ?? (state.error === 'not_found' ? t.notFound : t.protectErrors[state.error]) ?? t.retry, 'err']
      : ['', ''];
    $('.status').className = 'status ' + cls;
    $('.status').textContent = text;
  }

  function setLang(l) {
    lang = l;
    t = i18n.STRINGS[l];
    render();
  }

  // The popup's TR/EN switch applies here too, even while the card is open.
  try {
    chrome.storage.local.get(i18n.KEY).then((v) => v[i18n.KEY] && setLang(i18n.pickLang(v[i18n.KEY])));
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area === 'local' && changes[i18n.KEY]) setLang(i18n.pickLang(changes[i18n.KEY].newValue, lang));
    });
  } catch {
    // extension reloaded: keep the page's language
  }
  render();

  function set(phase, extra = {}) {
    Object.assign(state, { phase, reason: null, error: null, errorText: null }, extra);
    render();
  }

  const send = (msg) =>
    new Promise((resolve) => {
      try {
        chrome.runtime.sendMessage(msg, (res) => resolve(res ?? { ok: false, error: 'no_response' }));
      } catch {
        resolve({ ok: false, error: 'extension_reloaded' });
      }
    });

  function showRequest(r) {
    if (!r) return set('error', { error: 'not_found' });
    if (r.status === 'accepted') return set('accepted');
    if (r.status === 'rejected') return set('rejected', { reason: r.reason });
    set('pending');
  }

  async function poll(requestId) {
    const until = Date.now() + POLL_FOR_MS;
    while (Date.now() < until) {
      await new Promise((r) => setTimeout(r, POLL_MS));
      const res = await send({ type: 'requestStatus', requestId });
      if (!res.ok) continue;
      showRequest(res.data);
      if (res.data && res.data.status !== 'pending') return;
    }
  }

  btn.addEventListener('click', async () => {
    if (btn.disabled) return;
    set('sending');
    const res = await send({ type: 'protect', order });

    if (res.ok) {
      showRequest({ status: res.data.status });
      return poll(res.data.request_id);
    }
    if (res.error === 'already_requested' && res.body?.request_id) {
      showRequest({ status: res.body.status });
      return poll(res.body.request_id);
    }
    set('error', { error: res.error, errorText: res.error === 'bad_input' ? res.body?.message : null });
  });

  /** The text font and the wordmark's bold (fonts/, listed in web_accessible_resources). */
  function loadBrandFont() {
    try {
      const sans = new FontFace('CashDiff Sans', `url(${chrome.runtime.getURL('fonts/cashdiff-sans.woff2')})`, { weight: '300 700' });
      document.fonts.add(sans);
      sans.load().catch(() => {});
      const faces = [
        ['outfit-latin.woff2', 'U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD'],
        ['outfit-latin-ext.woff2', 'U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C0, U+2113, U+2C60-2C7F, U+A720-A7FF'],
      ];
      for (const [file, unicodeRange] of faces) {
        const face = new FontFace('CashDiff Outfit', `url(${chrome.runtime.getURL('fonts/' + file)})`, { weight: '700', unicodeRange });
        document.fonts.add(face);
        face.load().catch(() => {});
      }
    } catch {
      // falls back to the system font
    }
  }
})();
