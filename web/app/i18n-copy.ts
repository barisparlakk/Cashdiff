// Public site copy in Turkish and English. Turkish is the default (docs/PRODUCT.md:
// "English brand, Turkish UI and slogans"); English is for visitors whose browser asks for it,
// or anyone who picks it with the TR/EN switch (saved in the `lang` cookie).
// Turkish copy never puts a suffix right after a variable; sentences are built around them.

export type Lang = "tr" | "en";
export const LANG_COOKIE = "lang";

/**
 * Saves the visitor's language and reloads the page in it (browser only). Pages are static per
 * language and next.config.ts picks /tr or /en from this cookie. A full reload, not
 * router.refresh(): the router keeps pages it already prefetched in the old language.
 */
export function switchLang(lang: Lang) {
  document.cookie = `${LANG_COOKIE}=${lang}; path=/; max-age=31536000; samesite=lax`;
  const { pathname, search, hash } = window.location;
  const target = langSwitchTarget(pathname, search, hash, lang);
  if (target) window.location.assign(target);
  else window.location.reload();
}

/**
 * Where the language switch should go. On a directly prefixed URL (/tr/faq#feedback) the cookie
 * is not consulted, so a reload would stay in the old language: go to the same page under the
 * other prefix, keeping query and hash. Null means a plain reload is right (an unprefixed URL, which
 * the cookie rewrite serves, or the page is already in that language).
 */
export function langSwitchTarget(pathname: string, search: string, hash: string, lang: Lang): string | null {
  const m = /^\/(tr|en)(?=\/|$)(.*)$/.exec(pathname);
  if (!m || m[1] === lang) return null;
  return `/${lang}${m[2]}${search}${hash}`;
}

export type WaitlistError =
  | "invalid_request"
  | "invalid_email"
  | "consent_required"
  | "not_open"
  | "server_error"
  | "offline";
export type FeedbackSendError =
  | "invalid_request"
  | "bad_kind"
  | "too_short"
  | "too_long"
  | "invalid_email"
  | "not_open"
  | "server_error"
  | "offline";

export const copy = {
  tr: {
    switchLabel: "Dil",
    nav: {
      label: "Ana menü",
      skip: "İçeriğe geçin",
      footerLabel: "Alt menü",
      menu: "Menü",
      home: "Ana sayfa",
      start: "Başlayın",
      how: "Nasıl çalışır?",
      faq: "SSS",
      about: "Hakkımızda",
      app: "Panel",
      pool: "Havuz",
    },
    hero: {
      title: "Fiyat düşerse, farkı cebine.",
      lead: "CashDiff, telefonunuzdan veya bilgisayarınızdan aldığınız ürünün fiyatını 30 gün izler. Fiyat düşer ve düşük kalırsa farkı Solana cüzdanınıza test USDC olarak gönderir. Başvuru yapmanız gerekmez.",
      androidCta: "Seeker ve Android",
      tryDemo: "Demo mağazayı deneyin",
      openApp: "Web panelini açın",
      devnet: "Solana devnet’te ödeme sınırı alışveriş başına 5 test USDC’dir.",
      receipt: {
        paid: "Ödediğiniz tutar",
        qualifying: "Onaylanan fiyat",
        diff: "Fark",
        usdc: (usdc: string) => `Tahmini ödeme ≈ ${usdc}`,
        caption: (_rate: string) => "Örnek ödeme, 30 gün içinde onaylanan ilk fiyat düşüşüne göre hesaplanır. Üst sınır 5 test USDC’dir.",
      },
    },
    liveStrip: {
      label: "Canlı devnet havuz özeti",
      reserves: "Rezerv",
      active: "Aktif koruma",
      paid: "Toplam ödeme",
      rate: "Güncel kur",
      devnetGap: (gap: string) => `Devnet’te onay aralığı ${gap} (normalde 24 saat)`,
      normalGap: (gap: string) => `Onay aralığı ${gap}`,
      offline: "Devnet havuz verilerine şu anda ulaşılamıyor. Güncel kuru ve kuralları havuz sayfasında inceleyebilirsiniz.",
      poolLink: "Havuzu inceleyin",
    },
    seeker: {
      title: "Seeker ve Android",
      features: [
        {
          title: "Ürün paylaşımı",
          short: "Vatan veya MediaMarkt uygulamasından bir ürünü CashDiff ile paylaşın.",
        },
        {
          title: "Cüzdanla giriş",
          short: "Cüzdanınızla giriş yapabilirsiniz. E-posta adresi gerekmez.",
        },
        {
          title: "İki para biriminde takip",
          short: "Fiyatları ve iadelerinizi lira ve dolar cinsinden inceleyin.",
        },
        {
          title: "Ödeme bildirimleri",
          short: "Ödeme cüzdanınıza ulaştığında telefonunuza bildirim gelir.",
        },
      ],
      coingeckoCredit: "Kur verisi: CoinGecko",
      releasesLink: "GitHub’daki sürümler",
    },
    teasers: {
      rules: "24 saat kuralını inceleyin",
      setup: "Android kurulum rehberi",
      start: "Demo mağazada ödeme yapmadan sipariş verebilirsiniz. Telefon ve bilgisayar için kurulum adımlarını başlangıç rehberinde bulabilirsiniz.",
      guide: "Başlangıç rehberini açın",
      questions: "Koruma ve ödemeler hakkında bilgi edinin.",
      faqLink: "Sık sorulan sorular",
      stores: "Mağazanızda pilot uygulama başlatmak ister misiniz?",
      storesLink: "Bizimle iletişime geçin",
    },
    how: {
      title: "Nasıl çalışır?",
      steps: [
        {
          title: "Alışverişinizi paylaşın",
          body: "Seeker veya başka bir Android cihazda ürünü mağaza uygulamasından CashDiff ile paylaşın. Demo mağazada sipariş sayfasındaki “CashDiff uygulamasında koru” düğmesine dokunun. Bilgisayarda Chrome eklentisinin “Korumaya al” düğmesine tıklayın. CashDiff mağazadaki fiyatı doğrular ve korumayı Solana’ya kaydeder.",
        },
        {
          title: "CashDiff fiyatı 30 gün izler",
          body: "Fiyat düştüğünde CashDiff, normalde 24 saat sonra fiyatı yeniden kontrol eder. Fiyat hâlâ düşükse düşüş onaylanır. Ödeme tutarını ilk onaylanan düşüş belirler.",
        },
        {
          title: "Fark cüzdanınıza ödenir",
          body: "CashDiff farkı ödeme anındaki kurla test USDC’ye çevirir ve Solana cüzdanınıza gönderir. Devnet’te her alışveriş için en fazla 5 test USDC ödenir. Android’de ödeme bildirimi alırsınız.",
        },
      ],
      chart: {
        label: "30 günlük fiyat grafiğinde birkaç saatlik düşüş için ödeme yapılmaz. 24 saat süren ilk düşüş için ödeme yapılır.",
        paid: "Ödediğiniz fiyat",
        shortDip: "Kısa düşüş ödenmez",
        held: "24 saat",
        payout: "Ödenir",
        start: "Alışveriş",
        end: "30. gün",
      },
      why: {
        title: "Neden 24 saat?",
        body: "Vatan ve MediaMarkt’ta bazı ürünlerin fiyatı gece düşüp sabah eski düzeyine dönüyor. CashDiff, bu kısa süreli değişimleri ayırt etmek için fiyatı 24 saat sonra yeniden kontrol eder. İlk onaylanan düşüş, ödeme tutarını belirler.",
        devnetGap: (gap: string) =>
          `Devnet demosunda testleri hızlandırmak için iki fiyat kontrolü arasındaki süre ${gap} olarak ayarlanmıştır. Normal onay süresi 24 saattir.`,
        normalGap: (gap: string) => `Devnet havuzunda iki kontrol arasındaki güncel süre ${gap}.`,
        offlineGap:
          "Devnet demosunda iki kontrol arasında 20 saniye beklenir. Güncel süreyi havuz sayfasında görebilirsiniz.",
        poolLink: "Havuz kurallarını inceleyin",
      },
    },
    tryIt: {
      title: "CashDiff’e başlangıç",
      lead: "İlk denemeniz için demo mağazadan başlayabilirsiniz. CashDiff, Solana devnet’te alışveriş başına en fazla 5 test USDC öder.",
      mobile: {
        name: "Seeker ve Android",
        status: "Kaynak koddan kurulum · APK henüz yok",
        body: "Bir ürünün fiyatını takip etmek için ürünü mağaza uygulamasından CashDiff ile paylaşın.",
        steps: [
          "Projeyi GitHub’dan klonlayın. Node.js 20 veya üzerini, JDK 17’yi ve Android SDK’yı kurun. mobile/ klasöründeki .env.example dosyasını .env adıyla kopyalayın. Derleme için gereken herkese açık Supabase URL’si ve anon anahtarı bu dosyada yer alır.",
          "npm install komutunu çalıştırın. Rehberdeki adımları izleyerek emülatörü başlatın ve test cüzdanını kurun. Ardından npm run android komutunu çalıştırın.",
          "Ayarlar bölümünde “Cüzdanla giriş yap” düğmesine dokunun. Cüzdanınızda SOL bulunması gerekmez.",
          "Ürünü CashDiff ile paylaşın. Ödediğiniz tutarı, sipariş numarasını ve alışveriş tarihini girip onaylayın.",
        ],
        note: "APK yayımlanana kadar bu kurulum yöntemi geliştiricilere ve uygulamayı test edenlere yöneliktir.",
        link: "Android kurulum rehberi",
      },
      demo: {
        name: "Demo mağaza",
        status: "Kullanıma açık",
        body: "Gerçek ödeme yapmadan bir siparişi korumaya alın.",
        steps: [
          "CashDiff uygulamasında “Demo mağazadan al” düğmesine dokunun. Bilgisayarda önce aşağıdaki adımları izleyerek Chrome eklentisini kurun, ardından bağlantıdan demo mağazayı açın.",
          "Bir ürün seçin ve demo siparişinizi tamamlayın.",
          "Sipariş sayfasında “CashDiff uygulamasında koru” düğmesine dokunun. “Alışverişi koru” ekranındaki bilgileri onaylayın. Bilgisayarda “Korumaya al” düğmesine tıklayın.",
          "Canlı gösterimlerde CashDiff ekibi, parola korumalı yönetim panelinden fiyatı düşürür. CashDiff düşük fiyatı iki kez kontrol eder. Kontroller arasında normalde 24 saat, devnet demosunda 20 saniye geçer. Koruma durumunu web panelinden izleyebilirsiniz.",
        ],
        link: "Demo mağazayı açın",
      },
      app: {
        name: "Web paneli",
        status: "Kullanıma açık",
        body: "Koruma altındaki alışverişlerinizi, fiyat grafiklerini ve ödemelerinizi inceleyin.",
        steps: [
          "Paneli açın ve e-posta adresinize gönderilen tek kullanımlık kodla giriş yapın.",
          "Phantom cüzdanınızı bağlayın veya Google hesabınızla ya da e-posta adresinizle yeni bir cüzdan oluşturun.",
          "Her alışveriş için fiyat grafiğini inceleyin. Ödeme yapıldıysa işlemi Solana Explorer’da görüntüleyebilirsiniz.",
        ],
        link: "Paneli açın",
      },
      extension: {
        name: "Chrome eklentisi",
        status: "Yalnızca masaüstü · Web Mağazası’nda yok",
        body: "Demo siparişinizi Chrome’da korumaya alın. Android’de CashDiff uygulamasını kullanın.",
        steps: [
          "Projeyi GitHub’dan indirin ve arşivi açın. Chrome’da chrome://extensions sayfasına gidip geliştirici modunu etkinleştirin.",
          "“Paketlenmemiş öğe yükle” düğmesine tıklayın ve extension/ klasörünü seçin.",
          "CashDiff simgesini sabitleyin ve simgeye tıklayın. E-posta adresinize gelen kodla giriş yapın ve Solana cüzdan adresinizi kaydedin.",
          "Aşağıdaki bağlantıdan demo mağazayı açın. Sipariş verin ve onay sayfasında “Korumaya al” düğmesine tıklayın.",
        ],
        link: "GitHub’da kurulumu inceleyin",
      },
    },
    numbers: {
      title: "Fiyat ve ödeme verileri",
      dataTitle: "Mağaza fiyatlarının analizi",
      facts: [
        ["İlk 3 günde fiyat düşüşü görülen alışverişler", "%23"],
        ["Bir günde sona eren fiyat düşüşleri", "yaklaşık yarısı"],
        ["Ödeme koşullarını karşılayan alışverişler", "%4–5"],
        ["Alışveriş başına ödeme maliyeti", "fiyatın %0,06–0,10’u"],
      ],
      dataNote:
        "Vatan ve MediaMarkt’ta 79 ürünün 14–20 Kasım arasındaki yaklaşık 6 günlük fiyat verilerini inceledik. Ödeme kurallarını bu verilerle oluşturduğumuz örnek alışverişlere uyguladık. Sonuçlar 3 günlük izleme dönemine aittir ve 30 günlük dönem için alt sınır niteliğindedir.",
      liveTitle: "Güncel havuz verileri",
      live: {
        reserves: "Rezerv",
        active: "Aktif koruma",
        paid: "Toplam ödeme",
        rate: "Güncel kur",
        gap: "Devnet onay aralığı",
        cap: "Ödeme üst sınırı",
        testers: "Test kullanıcısı",
      },
      capValue: "5 test USDC",
      ratePerUsdc: (tl: string) => `${tl} = 1 USDC`,
      liveNote: "Veriler Solana devnet’ten alınır.",
      offlineBody: "Devnet verilerine şu anda ulaşılamıyor. Güncel rezervi ve kuru havuz sayfasında inceleyebilirsiniz.",
      offlineRules: [
        ["İzleme süresi", "30 gün"],
        ["Normal onay aralığı", "24 saat (devnet’te kısaltılabilir)"],
        ["Ödeme üst sınırı", "5 test USDC"],
      ],
      poolLink: "Havuzun ayrıntıları",
    },
    judges: {
      title: "CashDiff hakkında",
      model: {
        title: "İş modeli",
        body: "CashDiff alışveriş yapanlar için ücretsizdir. Planlanan modelde mağazalar, CashDiff bağlantısı üzerinden yapılan satışlar için komisyon öder. Bu komisyonlar havuza aktarılır ve fiyat farkı ödemelerini karşılar. Ölçtüğümüz ortalama ödeme maliyeti satış fiyatının yaklaşık binde biridir. Şu anda komisyonlar yalnızca devnet’te simüle edilmektedir.",
        pilot: "Mağazanızda pilot uygulama başlatmak için bizimle iletişime geçin.",
      },
      solana: {
        title: "Solana ve Seeker altyapısı",
        body: "Mobil uygulamada Mobile Wallet Adapter ve Sign In With Solana ile cüzdanınız üzerinden giriş yapabilirsiniz. CoinGecko verileriyle fiyatları lira ve dolar cinsinden karşılaştırabilirsiniz. CashDiff’in fiyat takip sistemi imzalı fiyat kayıtlarını Solana’ya gönderir. İlk düşüş onaylandığında devnet’te çalışan Anchor programı havuzdan cüzdanınıza en fazla 5 test USDC aktarır. Onay süresi normalde 24 saat, devnet demosunda 20 saniyedir.",
        program: "Program",
        explorer: "Solana Explorer’da görüntüleyin",
      },
      team: {
        title: "Ekip",
        members: [
          { name: "Selim", role: "Program ve web" },
          { name: "Barış", role: "Ajan, eklenti ve demo mağaza" },
        ],
      },
    },
    faq: {
      title: "Sık sorulan sorular",
      items: [
        {
          q: "CashDiff’i Seeker veya başka bir Android cihazda nasıl deneyebilirim?",
          a: "Henüz güncel bir APK yayımlanmadı. Uygulamayı kaynak koddan kurmak ve emülatörde çalıştırmak için GitHub’daki mobil kurulum rehberini izleyebilirsiniz. APK dosyaları yayımlandıkça GitHub Releases sayfasına eklenecektir.",
        },
        {
          q: "Android uygulamasında demo mağazayı nasıl denerim?",
          a: "Alışverişler sekmesinde “Demo mağazadan al” düğmesine dokunun ve demo siparişinizi verin. Gerçek ödeme alınmaz. Sipariş sayfasında “CashDiff uygulamasında koru” düğmesine dokunduğunuzda “Alışverişi koru” ekranı açılır. Ürün, fiyat ve sipariş numarası otomatik olarak doldurulur. Chrome eklentisi yalnızca masaüstünde kullanılabilir.",
        },
        {
          q: "CashDiff ücretli mi?",
          a: "CashDiff alışveriş yapanlar için ücretsizdir. Planlanan modelde mağazaların CashDiff üzerinden yapılan satışlar için ödeyeceği komisyonlar havuza aktarılacak ve fiyat farkı ödemelerini karşılayacaktır. Şu anda komisyonlar devnet’te simüle edilmektedir.",
        },
        {
          q: "CashDiff gerçek para ile ödeme yapıyor mu?",
          a: "Hayır. CashDiff şu anda Solana devnet’te alışveriş başına en fazla 5 test USDC öder. Tüm adımları demo mağazada deneyebilirsiniz. Gerçek mağazalarda ödeme başladığında bekleme listesine kaydolanlara haber vereceğiz.",
        },
        {
          q: "Hangi mağazalar destekleniyor?",
          a: "CashDiff şu anda Vatan Bilgisayar, MediaMarkt ve demo mağazayı destekliyor. Trendyol, Hepsiburada ve diğer mağazalar henüz desteklenmiyor.",
        },
        {
          q: "Fiyat düştüğünde ödeme ne zaman yapılır?",
          a: "Fiyatın alışverişten sonraki 30 gün içinde düşmesi ve normalde en az 24 saat düşük kalması gerekir. Devnet demosunda onay süresi 20 saniyedir. Güncel süreyi havuz sayfasında görebilirsiniz. İkinci kontrol düşüşü doğruladığında CashDiff farkı cüzdanınıza test USDC olarak gönderir. Android’de ödeme bildirimi alırsınız.",
        },
        {
          q: "Ödeme tutarı nasıl hesaplanır?",
          a: "Ödeme tutarı, ödediğiniz fiyat ile ilk onaylanan düşük fiyat arasındaki farktır. CashDiff bu farkı ödeme anındaki kurla test USDC’ye çevirir. Devnet’te alışveriş başına bir kez, en fazla 5 test USDC ödenir. 30 günlük süre içinde fiyat daha da düşerse ek ödeme yapılmaz.",
        },
        {
          q: "Mobil uygulamaya ve web paneline nasıl giriş yapabilirim?",
          a: "Seeker ve diğer Android cihazlarda Mobile Wallet Adapter ve Sign In With Solana ile cüzdanınızı kullanarak giriş yapabilirsiniz. E-posta adresi veya SOL bakiyesi gerekmez. Web paneline e-posta adresinize gelen kodla giriş yaptıktan sonra Phantom cüzdanınızı bağlayabilir veya Google hesabınızla ya da e-posta adresinizle yeni bir cüzdan oluşturabilirsiniz.",
        },
        {
          q: "CoinGecko verileri nasıl kullanılır?",
          a: "Android uygulamasında ürün fiyatlarını lira ve dolar cinsinden karşılaştırarak kur değişimlerinin etkisini görebilirsiniz. İadeler ekranında test USDC olarak aldığınız ödemenin hem ödeme günündeki hem de bugünkü lira karşılığını inceleyebilirsiniz.",
        },
        {
          q: "Alışveriş fiyatı nasıl doğrulanır?",
          a: "CashDiff girdiğiniz fiyatı mağazanın ürün sayfasındaki fiyatla karşılaştırır. Aradaki fark yaklaşık %2’yi aşarsa koruma başlatılmaz. Ödeme için fiyat düşüşünün belirlenen aralıkla iki kez doğrulanması gerekir.",
        },
        {
          q: "Hangi bilgilerimi saklıyorsunuz?",
          a: "Web paneline girişte e-posta adresinizi, mobil uygulamaya girişte yalnızca cüzdan adresinizi saklarız. Koruma kaydında ürün, fiyat, tarih ve cüzdan adresi yer alır. Aynı siparişin iki kez korunmasını önlemek için sipariş numaranızın yalnızca dijital özetini saklarız. Demo mağaza kendi siparişlerini numarasıyla kaydeder. Android’de bildirimleri etkinleştirirseniz bildirim jetonunuzu da saklarız.",
        },
      ],
    },
    feedback: {
      title: "İletişim ve geri bildirim",
      body: "Sorularınızı, önerilerinizi, hata bildirimlerinizi veya pilot uygulama taleplerinizi iletebilirsiniz. Her mesajı inceliyoruz.",
      kindLabel: "Konu",
      kinds: { idea: "Fikir", bug: "Hata", question: "Soru" },
      messageLabel: "Mesajınız",
      placeholders: {
        idea: "Hangi özelliğin eklenmesini istersiniz?",
        bug: "Sorunu ve hangi adımda ortaya çıktığını açıklayın.",
        question: "Sorunuzu yazın.",
      },
      emailLabel: "E-posta",
      optional: "(isteğe bağlı)",
      emailPlaceholder: "E-posta adresiniz",
      emailHint: "Yanıt almak isterseniz e-posta adresinizi girin. Adresinizi yalnızca bu mesaja yanıt vermek için kullanırız.",
      send: "Gönderin",
      sending: "Gönderiliyor…",
      done: "Mesajınızı aldık. Teşekkür ederiz.",
      doneWithEmail: "Mesajınızı aldık. Teşekkür ederiz. Gerekirse e-posta ile yanıt vereceğiz.",
      again: "Yeni mesaj yazın",
      errors: {
        invalid_request: "Geçersiz istek.",
        bad_kind: "Lütfen bir konu seçin.",
        too_short: "Mesajınız en az 5 karakter içermelidir.",
        too_long: "Mesajınız en fazla 2.000 karakter içerebilir.",
        invalid_email: "Geçerli bir e-posta adresi girin veya bu alanı boş bırakın.",
        not_open: "Şu anda geri bildirim alınamıyor. Lütfen daha sonra tekrar deneyin.",
        server_error: "Mesajınız gönderilemedi. Lütfen tekrar deneyin.",
        offline: "Sunucuya ulaşılamadı. Bağlantınızı kontrol edip tekrar deneyin.",
      } satisfies Record<FeedbackSendError, string>,
    },
    join: {
      title: "Gelişmelerden haberdar olun",
      body: "Gerçek mağazalarda ödemeler başladığında size e-posta ile haber verelim.",
    },
    footer: {
      made: "Solana devnet’te fiyat düşüşü koruması. CashDiff, Kasım 2026’da Dev3pack’te “Best App Overall on Solana” ödülünü kazandı.",
      coingecko: "Kur verisi: CoinGecko",
      app: "Panel",
      pool: "Havuz",
      github: "GitHub",
      feedback: "Geri bildirim",
      terms: "Kullanım koşulları",
      privacy: "Gizlilik",
    },
    waitlist: {
      emailLabel: "E-posta adresi",
      placeholder: "E-posta adresiniz",
      join: "Bekleme listesine katılın",
      joining: "Ekleniyor…",
      consent: "E-posta adresinizi yalnızca CashDiff kullanıma açıldığında size haber vermek için kullanırız. Adresinizin silinmesini dilediğiniz zaman talep edebilirsiniz.",
      done: "Bekleme listesine kaydoldunuz. CashDiff kullanıma açıldığında size e-posta göndereceğiz.",
      errors: {
        invalid_request: "Geçersiz istek.",
        invalid_email: "Lütfen geçerli bir e-posta adresi girin.",
        consent_required: "Devam etmek için lütfen kutuyu işaretleyin.",
        not_open: "Bekleme listesi henüz açılmadı. Lütfen daha sonra tekrar deneyin.",
        server_error: "Kaydınız tamamlanamadı. Lütfen tekrar deneyin.",
        offline: "Sunucuya ulaşılamadı. Bağlantınızı kontrol edip tekrar deneyin.",
      } satisfies Record<WaitlistError, string>,
    },
  },
  en: {
    switchLabel: "Language",
    nav: {
      label: "Main navigation",
      skip: "Skip to content",
      footerLabel: "Footer",
      menu: "Menu",
      home: "Home",
      start: "Get started",
      how: "How it works",
      faq: "FAQ",
      about: "About",
      app: "Dashboard",
      pool: "Pool",
    },
    hero: {
      title: "Price dropped? Get the diff.",
      lead: "CashDiff tracks prices for 30 days after a purchase on your phone or computer. If the price drops and stays lower, CashDiff sends the difference to your Solana wallet in test USDC. No claim is required.",
      androidCta: "Seeker & Android",
      tryDemo: "Try the demo store",
      openApp: "Open the dashboard",
      devnet: "Payouts on Solana devnet are limited to 5 test USDC per purchase.",
      receipt: {
        paid: "Purchase price",
        qualifying: "Confirmed lower price",
        diff: "Difference",
        usdc: (usdc: string) => `Estimated payout ≈ ${usdc}`,
        caption: (rate: string) =>
          `Example rate: ${rate}. The first confirmed price drop within 30 days determines the payout, up to 5 test USDC.`,
      },
    },
    liveStrip: {
      label: "Live devnet pool summary",
      reserves: "Reserves",
      active: "Active protections",
      paid: "Paid out",
      rate: "Current rate",
      devnetGap: (gap: string) => `Devnet confirmation interval: ${gap} (normally 24 hours)`,
      normalGap: (gap: string) => `Confirmation interval: ${gap}`,
      offline: "Devnet pool data is temporarily unavailable. Visit the pool page for the current rate and rules.",
      poolLink: "View pool",
    },
    seeker: {
      title: "Seeker & Android",
      features: [
        {
          title: "Share from store apps",
          short: "Share a product from the Vatan or MediaMarkt app to CashDiff.",
        },
        {
          title: "Wallet sign-in",
          short: "Sign in with your wallet without providing an email address.",
        },
        {
          title: "Currency comparison",
          short: "Compare prices and payouts in Turkish lira and US dollars.",
        },
        {
          title: "Payout notifications",
          short: "Receive a notification when a payout reaches your wallet.",
        },
      ],
      coingeckoCredit: "Data by CoinGecko",
      releasesLink: "GitHub releases",
    },
    teasers: {
      rules: "Review the 24-hour rule",
      setup: "Android setup guide",
      start: "Place a demo order without making a payment. The setup guide covers both mobile and desktop.",
      guide: "Open the setup guide",
      questions: "Learn about protection and payouts.",
      faqLink: "Read the FAQ",
      stores: "Interested in a pilot for your store?",
      storesLink: "Contact us",
    },
    how: {
      title: "How it works",
      steps: [
        {
          title: "Share your purchase",
          body: "On Seeker or another Android device, share the product with CashDiff from the store app. In the demo store, tap “Protect it in the CashDiff app” on the order page. On desktop, click “Protect” in the Chrome extension. CashDiff verifies the store price and records the protection on Solana.",
        },
        {
          title: "CashDiff tracks the price for 30 days",
          body: "CashDiff checks the price again after the confirmation interval, normally 24 hours. If the price remains lower, the drop is confirmed. The first confirmed drop determines the payout.",
        },
        {
          title: "Receive the difference in your wallet",
          body: "CashDiff converts the difference to test USDC at the current exchange rate and sends it to your Solana wallet. The devnet limit is 5 test USDC per purchase. On Android, you also receive a notification.",
        },
      ],
      chart: {
        label: "Over 30 days, a brief price drop earns no payout. The first drop that lasts 24 hours qualifies.",
        paid: "Purchase price",
        shortDip: "Brief drop, no payout",
        held: "24 hours",
        payout: "Paid",
        start: "Purchase",
        end: "Day 30",
      },
      why: {
        title: "Why 24 hours?",
        body: "At Vatan and MediaMarkt, some prices fall overnight and return to their previous level by morning. CashDiff checks the price again after 24 hours to exclude these temporary changes. The first confirmed drop determines the payout.",
        devnetGap: (gap: string) =>
          `The devnet demo uses a shorter interval of ${gap} for testing. The standard interval is 24 hours.`,
        normalGap: (gap: string) => `Current devnet pool confirmation interval: ${gap}.`,
        offlineGap:
          "The devnet demo uses a 20-second interval. Check the pool page for the live setting.",
        poolLink: "See pool rules",
      },
    },
    tryIt: {
      title: "Get started with CashDiff",
      lead: "Start with the demo store to try price protection. CashDiff pays up to 5 test USDC per purchase on Solana devnet.",
      mobile: {
        name: "Seeker & Android",
        status: "Build from source · No APK available",
        body: "Share a product from a store app to track its price.",
        steps: [
          "Clone the project from GitHub. Install Node.js 20 or later, JDK 17 and the Android SDK. In mobile/, copy .env.example to .env. The file includes the public Supabase URL and anon key required for the build.",
          "Run npm install. Follow the guide to start the emulator and install the test wallet, then run npm run android.",
          "In Settings, tap “Sign in with wallet”. You can sign in with 0 SOL.",
          "Share the product with CashDiff. Enter the purchase price, order number and date, then confirm.",
        ],
        note: "These instructions are for developers and testers until an APK is available.",
        link: "Open the Android setup guide",
      },
      demo: {
        name: "Demo store",
        status: "Available",
        body: "Protect a demo order without making a payment.",
        steps: [
          "In the CashDiff app, tap “Buy from the demo store”. On desktop, first install the Chrome extension as described below, then use the link to open the store.",
          "Select a product and complete the demo checkout.",
          "On the order page, tap “Protect it in the CashDiff app” and confirm the details on “Protect a purchase”. On desktop, click “Protect”.",
          "During live demonstrations, the CashDiff team lowers the price through the password-protected admin panel. CashDiff then checks the price twice, normally 24 hours apart or 20 seconds apart in the devnet demo. Track your purchase in the web dashboard.",
        ],
        link: "Open the demo store",
      },
      app: {
        name: "Web dashboard",
        status: "Available",
        body: "Review your protected purchases, price charts and payouts.",
        steps: [
          "Open the dashboard and sign in with the one-time code sent to your email.",
          "Connect Phantom or create a wallet with Google or email.",
          "Review the price chart for each purchase. For completed payouts, open the transaction in Solana Explorer.",
        ],
        link: "Open the dashboard",
      },
      extension: {
        name: "Chrome extension",
        status: "Desktop only · Not in Chrome Web Store",
        body: "Protect demo orders in Chrome. On Android, use the CashDiff app.",
        steps: [
          "Download and unzip the project from GitHub. Open chrome://extensions and turn on Developer mode.",
          "Click “Load unpacked” and select the extension/ folder.",
          "Pin and click the CashDiff icon. Sign in with your email code and save your Solana wallet address.",
          "Open the demo store using the link below, place an order and click “Protect” on the confirmation page.",
        ],
        link: "View setup on GitHub",
      },
    },
    numbers: {
      title: "Price and payout data",
      dataTitle: "Store price analysis",
      facts: [
        ["Purchases with a price drop within 3 days", "23%"],
        ["Drops reversed within a day", "about half"],
        ["Purchases qualifying for a payout", "4–5%"],
        ["Payout cost per purchase", "0.06–0.10% of the price"],
      ],
      dataNote:
        "We applied CashDiff’s payout rules to simulated purchases using about 6 days of price data for 79 products at Vatan and MediaMarkt from 14 to 20 November. These results cover a 3-day tracking period and provide lower bounds for the 30-day period.",
      liveTitle: "Current pool data",
      live: {
        reserves: "Reserves",
        active: "Active protections",
        paid: "Paid out",
        rate: "Current rate",
        gap: "Devnet confirmation interval",
        cap: "Payout cap",
        testers: "Testers",
      },
      capValue: "5 test USDC",
      ratePerUsdc: (tl: string) => `${tl} = 1 USDC`,
      liveNote: "Read from Solana devnet.",
      offlineBody:
        "Live devnet data is temporarily unavailable. Check the pool page for current reserves and rates.",
      offlineRules: [
        ["Tracking period", "30 days"],
        ["Standard confirmation interval", "24 hours (shorter on devnet)"],
        ["Payout cap", "5 test USDC"],
      ],
      poolLink: "Pool details",
    },
    judges: {
      title: "About CashDiff",
      model: {
        title: "Business model",
        body: "CashDiff is free for shoppers. Under the proposed model, stores would pay a commission on sales through CashDiff links. These commissions would fund the pool that covers price differences. Our analysis puts the average payout cost at about 0.1% of the purchase price. CashDiff currently simulates commissions on devnet.",
        pilot: "Contact us to discuss a pilot for your store.",
      },
      solana: {
        title: "Solana and Seeker",
        body: "The mobile app uses Mobile Wallet Adapter and Sign In With Solana for wallet sign-in. CoinGecko data lets shoppers compare prices in lira and dollars. CashDiff records signed price observations on Solana. Once the first price drop is confirmed, the Anchor program transfers up to 5 test USDC from the pool to the shopper’s wallet. Confirmation normally takes 24 hours, or 20 seconds in the devnet demo.",
        program: "Program",
        explorer: "View in Solana Explorer",
      },
      team: {
        title: "Team",
        members: [
          { name: "Selim", role: "Program and web" },
          { name: "Barış", role: "Agent, extension and demo store" },
        ],
      },
    },
    faq: {
      title: "Frequently asked questions",
      items: [
        {
          q: "How can I try CashDiff on Seeker or another Android device?",
          a: "A current APK is not yet available. The mobile README on GitHub explains how to build the app from source and run it on an emulator. Packaged builds will appear on GitHub Releases.",
        },
        {
          q: "How do I try the demo store in the Android app?",
          a: "In the Purchases tab, tap “Buy from the demo store” and place a demo order. No payment is required. On the order page, tap “Protect it in the CashDiff app”. The “Protect a purchase” screen opens with the product, price and order number filled in. The Chrome extension is available only on desktop.",
        },
        {
          q: "Is there a fee for using CashDiff?",
          a: "CashDiff is free for shoppers. Under the proposed model, stores would pay commissions on sales through CashDiff. These commissions would fund the payout pool. CashDiff currently simulates commissions on devnet.",
        },
        {
          q: "Does CashDiff pay real money?",
          a: "No. CashDiff currently pays up to 5 test USDC per purchase on Solana devnet. You can try the full process in the demo store. We will notify people on the waitlist when payouts become available at retail stores.",
        },
        {
          q: "Which stores does CashDiff support?",
          a: "CashDiff currently supports Vatan Bilgisayar, MediaMarkt and the demo store. Support for Trendyol, Hepsiburada and other stores is not yet available.",
        },
        {
          q: "When will I receive a payout after a price drop?",
          a: "The price must drop within 30 days of purchase and normally remain lower for at least 24 hours. The devnet demo uses a 20-second interval. The pool page shows the current setting. Once the second check confirms the drop, CashDiff sends test USDC to your wallet. On Android, you also receive a notification.",
        },
        {
          q: "How is the payout calculated?",
          a: "CashDiff uses the difference between your purchase price and the first confirmed lower price. It converts that difference to test USDC at the rate in effect at payment. Each purchase qualifies for one payout of up to 5 test USDC on devnet. Further price drops during the 30 days do not increase the payout.",
        },
        {
          q: "How do I sign in to the mobile app or web dashboard?",
          a: "On Seeker and other Android devices, sign in with your wallet using Mobile Wallet Adapter and Sign In With Solana. No email address or SOL balance is required. On the web dashboard, sign in with an email code, then connect Phantom or create a wallet with Google or email.",
        },
        {
          q: "How does CashDiff use CoinGecko data?",
          a: "The Android app uses CoinGecko exchange rates to show prices in Turkish lira and US dollars. This helps you assess the effect of currency movements. You can also compare the lira value of each test USDC payout on the payment date and today.",
        },
        {
          q: "How does CashDiff verify the purchase price?",
          a: "CashDiff compares the price you enter with the price on the store’s product page. If the difference exceeds about 2%, the purchase is ineligible for protection. A payout also requires two checks confirming the price drop at the specified interval.",
        },
        {
          q: "What information does CashDiff store?",
          a: "For sign-in, we store your email address on the web or only your wallet address on mobile. Each protection record includes the product, price, date and wallet address. We store only a hash of the order number to prevent duplicate protection. The demo store keeps its own orders with their numbers. If you enable Android notifications, we also store your push notification token.",
        },
      ],
    },
    feedback: {
      title: "Contact and feedback",
      body: "Send a question, suggestion, bug report or request for a store pilot. We review every message.",
      kindLabel: "Topic",
      kinds: { idea: "Idea", bug: "Bug", question: "Question" },
      messageLabel: "Your message",
      placeholders: {
        idea: "Describe the feature you would like to see.",
        bug: "Describe the issue and when it occurred.",
        question: "Enter your question.",
      },
      emailLabel: "Email",
      optional: "(optional)",
      emailPlaceholder: "Your email address",
      emailHint: "Provide your email address if you would like a reply. We use it only to respond to this message.",
      send: "Send",
      sending: "Sending…",
      done: "Thank you. We have received your message.",
      doneWithEmail: "Thank you. We have received your message and will reply by email if needed.",
      again: "Write another message",
      errors: {
        invalid_request: "Invalid request.",
        bad_kind: "Select a topic.",
        too_short: "Enter at least 5 characters.",
        too_long: "Limit your message to 2,000 characters.",
        invalid_email: "Enter a valid email address or leave this field blank.",
        not_open: "Feedback is temporarily unavailable. Please try again later.",
        server_error: "We could not send your message. Please try again.",
        offline: "Unable to reach the server. Check your connection and try again.",
      } satisfies Record<FeedbackSendError, string>,
    },
    join: {
      title: "Launch updates",
      body: "Join the waitlist to receive an email when payouts become available at retail stores.",
    },
    footer: {
      made: "Price-drop protection on Solana devnet. Best App Overall on Solana at Dev3pack, November 2026.",
      coingecko: "Data by CoinGecko",
      app: "Dashboard",
      pool: "Pool",
      github: "GitHub",
      feedback: "Feedback",
      terms: "Terms",
      privacy: "Privacy",
    },
    waitlist: {
      emailLabel: "Email address",
      placeholder: "Your email address",
      join: "Join the waitlist",
      joining: "Joining…",
      consent: "We use your email address only to notify you when CashDiff launches. You may request its deletion at any time.",
      done: "You have joined the waitlist. We will email you when CashDiff launches.",
      errors: {
        invalid_request: "Invalid request.",
        invalid_email: "Please enter a valid email address.",
        consent_required: "Select the checkbox to continue.",
        not_open: "The waitlist is not open yet. Please try again later.",
        server_error: "We could not complete your registration. Please try again.",
        offline: "Unable to reach the server. Check your connection and try again.",
      } satisfies Record<WaitlistError, string>,
    },
  },
} as const;

export type Copy = (typeof copy)[Lang];
