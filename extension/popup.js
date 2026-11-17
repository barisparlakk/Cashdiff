import { SUPABASE_URL, SUPABASE_ANON_KEY } from './config.js';
import { createApi, ApiError } from './lib/api.js';
import { isSolanaAddress } from './lib/wallet.js';

const storage = {
  get: async (k) => (await chrome.storage.local.get(k))[k],
  set: (k, v) => chrome.storage.local.set({ [k]: v }),
  remove: (k) => chrome.storage.local.remove(k),
};
const api = createApi({ url: SUPABASE_URL, anonKey: SUPABASE_ANON_KEY, fetch: (...a) => fetch(...a), storage });

const $ = (id) => document.getElementById(id);
const STATUS = { pending: 'Kontrol ediliyor', accepted: 'Korumada', rejected: 'Reddedildi' };
const tl = (k) => new Intl.NumberFormat('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(k / 100) + ' TL';

function say(text, cls = '') {
  $('msg').className = cls;
  $('msg').textContent = text;
}

function errorText(e) {
  if (!(e instanceof ApiError)) return 'Bağlantı hatası. İnternetini kontrol et.';
  if (e.code === 'otp_expired' || e.status === 403) return 'Kod hatalı ya da süresi dolmuş.';
  if (e.status === 429 || e.code === 'over_email_send_rate_limit') return 'Çok fazla deneme. Birkaç dakika sonra tekrar dene.';
  return e.message || 'Bir hata oluştu.';
}

async function busy(button, fn) {
  button.disabled = true;
  try {
    await fn();
  } catch (e) {
    say(errorText(e), 'err');
  } finally {
    button.disabled = false;
  }
}

async function render() {
  const s = await api.session().catch(() => null);
  $('signed-out').hidden = !!s;
  $('signed-in').hidden = !s;
  if (!s) return;

  $('who').textContent = s.user.email;
  const wallet = await api.getWallet().catch(() => null);
  $('wallet').value = wallet ?? '';
  if (!wallet) say('Ödeme alabilmek için Solana cüzdan adresini ekle.');

  const list = $('requests');
  const requests = await api.recentRequests().catch(() => []);
  if (requests.length === 0) return;
  list.replaceChildren(
    ...requests.map((r) => {
      const li = document.createElement('li');
      const row = document.createElement('div');
      row.className = 'row';
      const name = document.createElement('span');
      const slug = decodeURIComponent(new URL(r.product_url).pathname.split('/').pop() ?? '');
      const label = slug.replace(/\.html?$/, '').replace(/-p-\d+$/, '').replace(/-/g, ' ');
      name.textContent = label.length > 28 ? label.slice(0, 27) + '…' : label;
      const status = document.createElement('span');
      status.className = r.status;
      status.textContent = STATUS[r.status] ?? r.status;
      row.append(name, status);
      const price = document.createElement('div');
      price.className = 'muted';
      price.textContent = `${tl(r.claimed_price)} · ${new Date(r.created_at).toLocaleDateString('tr-TR')}`;
      li.append(row, price);
      return li;
    }),
  );
}

$('email-form').addEventListener('submit', (ev) => {
  ev.preventDefault();
  const email = $('email').value.trim();
  busy(ev.submitter, async () => {
    await api.sendCode(email);
    $('sent-to').textContent = email;
    $('email-form').hidden = true;
    $('code-form').hidden = false;
    $('code').focus();
    say('Kod gönderildi. Gelen kutunu (ve spam klasörünü) kontrol et.', 'ok');
  });
});

$('code-form').addEventListener('submit', (ev) => {
  ev.preventDefault();
  busy(ev.submitter, async () => {
    await api.verifyCode($('sent-to').textContent, $('code').value.replace(/\D/g, ''));
    say('Giriş yapıldı.', 'ok');
    await render();
  });
});

$('back').addEventListener('click', () => {
  $('code-form').hidden = true;
  $('email-form').hidden = false;
  say('');
});

$('wallet-form').addEventListener('submit', (ev) => {
  ev.preventDefault();
  const address = $('wallet').value.trim();
  if (!isSolanaAddress(address)) return say('Bu geçerli bir Solana adresi değil.', 'err');
  busy(ev.submitter, async () => {
    await api.setWallet(address);
    say('Cüzdan kaydedildi.', 'ok');
  });
});

$('sign-out').addEventListener('click', async () => {
  await api.signOut();
  say('Çıkış yapıldı.');
  await render();
});

render();
