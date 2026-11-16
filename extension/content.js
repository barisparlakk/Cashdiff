// Runs only on order confirmation pages of supported stores (see manifest "matches").
// Shows a small CashDiff card; nothing is sent until the user clicks the button.
(function () {
  const order = globalThis.CashDiffOrder?.readOrder(document);
  if (!order || document.getElementById('cashdiff-root')) return;

  const POLL_MS = 5000;
  const POLL_FOR_MS = 2 * 60 * 1000;
  const tl = (k) => new Intl.NumberFormat('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(k / 100) + ' TL';

  const REASONS = {
    price_mismatch: 'Ürün sayfasındaki fiyat siparişle uyuşmadı.',
    exposure_limit: 'Havuz şu an yeni koruma kabul etmiyor. Biraz sonra tekrar dene.',
    fetch_failed: 'Ajan ürün sayfasını okuyamadı.',
    not_a_product_page: 'Bağlantı bir ürün sayfası değil.',
    already_protected: 'Bu sipariş zaten korumada.',
    internal_error: 'Bir hata oluştu.',
  };

  // ---- UI (shadow DOM so the store's CSS can't touch it) ----
  const host = document.createElement('div');
  host.id = 'cashdiff-root';
  const root = host.attachShadow({ mode: 'closed' });
  root.innerHTML = `
    <style>
      :host { all: initial; }
      .card { position: fixed; right: 16px; bottom: 16px; z-index: 2147483647; width: min(340px, calc(100vw - 32px));
        background: #0b1f44; color: #fff; border-radius: 14px; padding: 16px; box-shadow: 0 10px 30px rgba(0,0,0,.3);
        font: 14px/1.45 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; }
      .head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 8px; }
      .brand { font-weight: 800; font-size: 16px; letter-spacing: .2px; }
      .brand b { color: #ffd23f; }
      .close { all: unset; cursor: pointer; color: #9fb0d0; font-size: 18px; line-height: 1; padding: 2px 6px; }
      p { margin: 0 0 12px; color: #dbe3f3; }
      .price { color: #fff; font-weight: 700; }
      .btn { all: unset; box-sizing: border-box; display: block; width: 100%; text-align: center; cursor: pointer;
        background: #ffd23f; color: #0b1f44; font-weight: 800; border-radius: 10px; padding: 11px 12px; }
      .btn[disabled] { opacity: .6; cursor: default; }
      .status { margin-top: 10px; font-size: 13px; color: #dbe3f3; }
      .ok { color: #7ee2a8; font-weight: 700; }
      .err { color: #ffb4a8; }
      .small { font-size: 12px; color: #9fb0d0; margin-top: 8px; }
    </style>
    <div class="card" role="dialog" aria-label="CashDiff">
      <div class="head"><span class="brand">cash<b>dıff</b></span><button class="close" aria-label="Kapat">×</button></div>
      <p>Bu siparişi fiyat düşüşüne karşı koru: <span class="price"></span> fiyat 30 gün içinde düşerse farkı USDC olarak öde.</p>
      <button class="btn">Korumaya al</button>
      <div class="status" role="status" aria-live="polite"></div>
      <div class="small">Yalnızca sipariş no, ürün bağlantısı, fiyat ve tarih gönderilir.</div>
    </div>`;
  root.querySelector('.price').textContent = tl(order.priceKurus);
  const btn = root.querySelector('.btn');
  const statusEl = root.querySelector('.status');
  root.querySelector('.close').addEventListener('click', () => host.remove());
  document.documentElement.appendChild(host);

  function show(text, cls = '') {
    statusEl.className = 'status ' + cls;
    statusEl.textContent = text;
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
    if (!r) return show('Talep bulunamadı.', 'err');
    if (r.status === 'accepted') {
      btn.textContent = 'Korumada ✓';
      return show('Korumaya alındı. Fiyat düşerse farkı cüzdanına göndereceğiz.', 'ok');
    }
    if (r.status === 'rejected') {
      btn.textContent = 'Korunamadı';
      return show(REASONS[r.reason] ?? 'Talep reddedildi.', 'err');
    }
    btn.textContent = 'Kontrol ediliyor…';
    show('Ajan ürün sayfasındaki fiyatı kontrol ediyor. Bu sekmeyi kapatabilirsin; sonucu CashDiff simgesinden görebilirsin.');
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
    btn.disabled = true;
    btn.textContent = 'Gönderiliyor…';
    show('');
    const res = await send({ type: 'protect', order });

    if (res.ok) {
      showRequest({ status: res.data.status });
      return poll(res.data.request_id);
    }
    if (res.error === 'already_requested' && res.body?.request_id) {
      showRequest({ status: res.body.status });
      return poll(res.body.request_id);
    }
    btn.disabled = false;
    btn.textContent = 'Korumaya al';
    const messages = {
      not_signed_in: 'Önce giriş yap: tarayıcıdaki CashDiff simgesine tıkla.',
      wallet_missing: 'Önce Solana cüzdan adresini ekle: CashDiff simgesine tıkla.',
      already_requested: 'Bu sipariş zaten korumada ya da kontrol ediliyor.',
      unsupported_store: 'Bu mağazadaki alışverişleri henüz koruyamıyoruz.',
      bad_input: res.body?.message ?? 'Sipariş bilgileri okunamadı.',
      extension_reloaded: 'Eklenti güncellendi. Sayfayı yenile.',
    };
    show(messages[res.error] ?? 'Bağlantı hatası. Tekrar dene.', 'err');
  });
})();
