// Popup and order-card text in Turkish and English. Classic script (content scripts can't be ES
// modules): it defines globalThis.CashDiffI18n, used by popup.js, content.js and the tests.
// The choice is saved as `lang` in chrome.storage.local and shared by the popup and the card.
(function () {
  const LANGS = ['tr', 'en'];
  const KEY = 'lang';

  const tr = {
    switchLabel: 'Dil',
    slogan: 'Fiyat düşerse, farkı cebine.',
    intro: 'Alışverişini koru. Fiyat 30 gün içinde düşerse farkı USDC olarak cüzdanına gönderiyoruz.',
    steps: ['Alışveriş yap', 'Siparişi korumaya al', 'Fiyat düşerse farkı al'],
    signIn: 'Giriş yap',
    email: 'E-posta',
    emailPlaceholder: 'sen@ornek.com',
    sendCode: 'Kod gönder',
    codeSentTo: (email) => `Kodu ${email} adresine gönderdik.`,
    code: 'E-postadaki kod',
    changeEmail: 'E-postayı değiştir',
    signOut: 'Çıkış yap',
    shadowTitle: 'Bu ürünü aldın mı?',
    shadowPaid: 'Ödediğin fiyat (TL)',
    shadowPaidPlaceholder: 'ör. 1.189,00',
    shadowDate: 'Satın alma tarihi',
    shadowSave: 'Aldım, kaydet',
    shadowSaved: 'Kaydedildi ✓',
    shadowNote: 'Test için: bu alışverişi korumaya almaz, ödeme yapmaz. Yalnızca ürün, ödediğin fiyat, sayfadaki fiyat, kategori ve tarih kaydedilir.',
    product: 'Ürün',
    wallet: 'Ödeme cüzdanı',
    walletHint: 'Solana adresi · devnet USDC buraya gelir',
    walletPlaceholder: 'ör. 41bW…m9eS',
    save: 'Kaydet',
    walletLinked: 'Bağlı',
    walletMissing: 'Eksik',
    requests: 'Korumalarım',
    noRequests: 'Henüz koruma yok.',
    noRequestsHint: 'Demo mağazadan bir şey al, sipariş sayfasında “Korumaya al”a tıkla.',
    openDemo: 'Demo mağazayı aç',
    status: { pending: 'Kontrol ediliyor', accepted: 'Korumada', rejected: 'Reddedildi', paid: 'Ödendi' },
    paidTitle: (usdc) => `💸 ${usdc} USDC ödendi`,
    paidBody: (name, drop) => `${name} fiyatı ${drop} düştü. Farkı cüzdanına gönderdik.`,
    paidBodyNoDrop: (name) => `${name} fiyatı düştü. Farkı cüzdanına gönderdik.`,
    viewTx: 'İşlemi gör',
    locale: 'tr-TR',

    errNetwork: 'Bağlantı hatası. İnternetini kontrol et.',
    errDuplicate: 'Bu alışverişi zaten kaydettin.',
    errDenied: 'Kaydedilemedi. Çıkış yapıp tekrar giriş yap.',
    errCode: 'Kod hatalı ya da süresi dolmuş.',
    errRate: 'Çok fazla deneme. Birkaç dakika sonra tekrar dene.',
    errGeneric: 'Bir hata oluştu.',
    shadowErrors: {
      no_product: 'Bu sayfada ürün bilgisi bulamadık. Ürün sayfasında olduğundan emin ol.',
      stale_page: 'Sayfa değişmiş görünüyor. Sayfayı yenileyip tekrar dene.',
      not_supported: 'Bu mağaza desteklenmiyor.',
    },
    shadowUnreadable: 'Ürün okunamadı.',
    enterPaid: 'Ödediğin fiyatı yaz, ör. 1.189,00',
    shadowThanks: 'Kaydedildi. Teşekkürler, bu veri CashDiff’in gerçek mağazalarda nasıl çalışacağını ölçmemize yardım ediyor.',
    addWallet: 'Ödeme alabilmek için Solana cüzdan adresini ekle.',
    codeSent: 'Kod gönderildi. Gelen kutunu (ve spam klasörünü) kontrol et.',
    signedIn: 'Giriş yapıldı.',
    badWallet: 'Bu geçerli bir Solana adresi değil.',
    walletSaved: 'Cüzdan kaydedildi.',
    signedOut: 'Çıkış yapıldı.',

    // Order-page card
    close: 'Kapat',
    cardTitle: 'Bu siparişi koru',
    cardBody: 'Fiyat 30 gün içinde düşerse farkı USDC olarak cüzdanına göndeririz.',
    cardPaid: 'Ödediğin',
    cardWindow: 'Koruma',
    cardDays: '30 gün',
    protect: 'Korumaya al',
    sending: 'Gönderiliyor…',
    checking: 'Kontrol ediliyor…',
    protectedBtn: 'Korumada ✓',
    notProtected: 'Korunamadı',
    track: ['Gönderildi', 'Fiyat kontrolü', 'Korumada'],
    pendingMsg: 'Ajan ürün sayfasındaki fiyatı kontrol ediyor. Bu sekmeyi kapatabilirsin; sonucu CashDiff simgesinden görebilirsin.',
    acceptedMsg: 'Korumaya alındı. Fiyat düşerse farkı cüzdanına göndereceğiz.',
    notFound: 'Talep bulunamadı.',
    rejectedMsg: 'Talep reddedildi.',
    privacy: 'Yalnızca sipariş no, ürün bağlantısı, fiyat ve tarih gönderilir.',
    reasons: {
      price_mismatch: 'Ürün sayfasındaki fiyat siparişle uyuşmadı.',
      exposure_limit: 'Havuz şu an yeni koruma kabul etmiyor. Biraz sonra tekrar dene.',
      fetch_failed: 'Ajan ürün sayfasını okuyamadı.',
      not_a_product_page: 'Bağlantı bir ürün sayfası değil.',
      already_protected: 'Bu sipariş zaten korumada.',
      internal_error: 'Bir hata oluştu.',
    },
    protectErrors: {
      not_signed_in: 'Önce giriş yap: tarayıcıdaki CashDiff simgesine tıkla.',
      wallet_missing: 'Önce Solana cüzdan adresini ekle: CashDiff simgesine tıkla.',
      already_requested: 'Bu sipariş zaten korumada ya da kontrol ediliyor.',
      unsupported_store: 'Bu mağazadaki alışverişleri henüz koruyamıyoruz.',
      bad_input: 'Sipariş bilgileri okunamadı.',
      extension_reloaded: 'Eklenti güncellendi. Sayfayı yenile.',
    },
    retry: 'Bağlantı hatası. Tekrar dene.',
  };

  const en = {
    switchLabel: 'Language',
    slogan: 'Price drops? Pocket the difference.',
    intro: 'Protect a purchase. If the price drops within 30 days, we send the difference to your wallet in USDC.',
    steps: ['Shop as usual', 'Protect the order', 'Get the difference if the price drops'],
    signIn: 'Sign in',
    email: 'Email',
    emailPlaceholder: 'you@example.com',
    sendCode: 'Send code',
    codeSentTo: (email) => `We sent a code to ${email}.`,
    code: 'Code from the email',
    changeEmail: 'Use a different email',
    signOut: 'Sign out',
    shadowTitle: 'Did you buy this?',
    shadowPaid: 'Price you paid (TL)',
    shadowPaidPlaceholder: 'e.g. 1.189,00',
    shadowDate: 'Purchase date',
    shadowSave: 'I bought it, save',
    shadowSaved: 'Saved ✓',
    shadowNote: 'For testing: this does not protect the purchase or pay anything. Only the product, the price you paid, the page price, category and date are saved.',
    product: 'Product',
    wallet: 'Payout wallet',
    walletHint: 'Solana address · devnet USDC is sent here',
    walletPlaceholder: 'e.g. 41bW…m9eS',
    save: 'Save',
    walletLinked: 'Linked',
    walletMissing: 'Missing',
    requests: 'My protections',
    noRequests: 'No protections yet.',
    noRequestsHint: 'Buy something in the demo store, then click “Protect” on the order page.',
    openDemo: 'Open the demo store',
    status: { pending: 'Checking', accepted: 'Protected', rejected: 'Rejected', paid: 'Paid' },
    paidTitle: (usdc) => `💸 You've been paid ${usdc} USDC`,
    paidBody: (name, drop) => `The price of ${name} dropped ${drop}. We sent the difference to your wallet.`,
    paidBodyNoDrop: (name) => `The price of ${name} dropped. We sent the difference to your wallet.`,
    viewTx: 'View transaction',
    locale: 'en-GB',

    errNetwork: 'Connection error. Check your internet.',
    errDuplicate: 'You already saved this purchase.',
    errDenied: 'Could not save. Sign out and sign in again.',
    errCode: 'The code is wrong or has expired.',
    errRate: 'Too many tries. Try again in a few minutes.',
    errGeneric: 'Something went wrong.',
    shadowErrors: {
      no_product: 'No product found on this page. Make sure you are on a product page.',
      stale_page: 'The page seems to have changed. Reload it and try again.',
      not_supported: 'This store is not supported.',
    },
    shadowUnreadable: 'Could not read the product.',
    enterPaid: 'Enter the price you paid, e.g. 1.189,00',
    shadowThanks: 'Saved. Thank you, this helps us measure how CashDiff would work on real stores.',
    addWallet: 'Add your Solana wallet address to receive payouts.',
    codeSent: 'Code sent. Check your inbox (and spam folder).',
    signedIn: 'Signed in.',
    badWallet: 'This is not a valid Solana address.',
    walletSaved: 'Wallet saved.',
    signedOut: 'Signed out.',

    close: 'Close',
    cardTitle: 'Protect this order',
    cardBody: 'If the price drops within 30 days, we send the difference to your wallet in USDC.',
    cardPaid: 'You paid',
    cardWindow: 'Protection',
    cardDays: '30 days',
    protect: 'Protect',
    sending: 'Sending…',
    checking: 'Checking…',
    protectedBtn: 'Protected ✓',
    notProtected: 'Not protected',
    track: ['Sent', 'Price check', 'Protected'],
    pendingMsg: 'The agent is checking the price on the product page. You can close this tab; see the result from the CashDiff icon.',
    acceptedMsg: 'Protected. If the price drops, we will send the difference to your wallet.',
    notFound: 'Request not found.',
    rejectedMsg: 'The request was rejected.',
    privacy: 'Only the order number, product link, price and date are sent.',
    reasons: {
      price_mismatch: 'The price on the product page did not match the order.',
      exposure_limit: 'The pool is not taking new protections right now. Try again later.',
      fetch_failed: 'The agent could not read the product page.',
      not_a_product_page: 'The link is not a product page.',
      already_protected: 'This order is already protected.',
      internal_error: 'Something went wrong.',
    },
    protectErrors: {
      not_signed_in: 'Sign in first: click the CashDiff icon in your browser.',
      wallet_missing: 'Add your Solana wallet address first: click the CashDiff icon.',
      already_requested: 'This order is already protected or being checked.',
      unsupported_store: 'We cannot protect purchases from this store yet.',
      bad_input: 'Could not read the order details.',
      extension_reloaded: 'The extension was updated. Reload the page.',
    },
    retry: 'Connection error. Try again.',
  };

  const STRINGS = { tr, en };

  /** The saved choice, else the first hint that is a supported language (page, browser), else Turkish. */
  function pickLang(saved, ...hints) {
    if (LANGS.includes(saved)) return saved;
    for (const h of hints) {
      const l = String(h ?? '').slice(0, 2).toLowerCase();
      if (LANGS.includes(l)) return l;
    }
    return 'tr';
  }

  /** "2.150,00 TL" or "2,150.00 TL". */
  function formatTL(kurus, lang) {
    const nf = new Intl.NumberFormat(lang === 'en' ? 'en-US' : 'tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    return `${nf.format(kurus / 100)} TL`;
  }

  globalThis.CashDiffI18n = { LANGS, KEY, STRINGS, pickLang, formatTL };
})();
