// Front-page copy in Turkish and English. Turkish is the default (docs/PRODUCT.md:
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
      label: "Sayfa bölümleri",
      menu: "Menü",
      seeker: "Seeker ve Android",
      how: "Nasıl çalışır",
      try: "Dene",
      numbers: "Rakamlar",
      faq: "SSS",
      judges: "Jüri için",
      app: "Panel",
      pool: "Havuz",
    },
    hero: {
      eyebrow: "Solana Seeker · Android · Web",
      title: "Fiyat düşerse, farkı cebine.",
      lead: "Telefonundan ya da masaüstünden alışveriş yap; 30 gün içinde fiyat düşerse CashDiff farkı Solana cüzdanına USDC olarak öder (şimdilik devnet’te test USDC). CoinGecko verisiyle fiyatın gerçekten mi düştüğünü, yoksa sadece liranın mı gerilediğini gör.",
      androidCta: "Seeker ve Android",
      tryDemo: "Demo mağazada dene",
      openApp: "Masaüstü panelini aç",
      devnet: "Şu an Solana devnet’te, alışveriş başına en fazla 5 test USDC ile çalışıyor.",
      receipt: {
        paid: "Ödediğin",
        qualifying: "Onaylanan yeni fiyat",
        diff: "Fark",
        usdc: (usdc: string) => `≈ ${usdc} cüzdanına`,
        caption: "Örnek: 30 gün içinde ilk onaylanan düşüşe göre ödenir (üst sınır 5 test USDC).",
      },
    },
    liveStrip: {
      label: "Canlı devnet havuz özeti",
      reserves: "Rezerv",
      active: "Aktif koruma",
      paid: "Toplam ödeme",
      rate: "Güncel kur",
      devnetGap: (gap: string) => `Devnet demo aralığı: ${gap} (normalde 24 saat)`,
      normalGap: (gap: string) => `Onay bekleme süresi: ${gap}`,
      offline: "Canlı devnet havuz verileri şu an okunamıyor. Güncel kur ve kurallar için havuz sayfasına bak.",
      poolLink: "Havuzu gör",
    },
    seeker: {
      title: "Seeker ve Android",
      lead: "Türkiye’de alışveriş telefon uygulamalarında yapılır. CashDiff’in Android uygulaması Solana Seeker ve Android telefonlar için tasarlandı: ürünü mağaza uygulamasından paylaş, cüzdanınla giriş yap, ödeme gelince bildirim al.",
      features: [
        {
          title: "Mağaza uygulamasından paylaş",
          body: "Vatan veya MediaMarkt’ta ürünü açıp Android Paylaş menüsünden CashDiff’i seç ya da ürün bağlantısını yapıştır. Demo mağazada sipariş sayfasındaki “CashDiff uygulamasında koru” düğmesi seni bilgiler dolu olarak uygulamaya geri getirir.",
        },
        {
          title: "Cüzdanla giriş, e-posta yok",
          body: "Mobile Wallet Adapter ve Sign In With Solana ile cüzdanın hesabın olur. İmza ücretsizdir, 0 SOL ile çalışır. Seeker Genesis Token sahiplerine rozet görünür.",
        },
        {
          title: "Lira ve dolar bağlamı",
          body: "Ürün fiyatlarını lira ve dolar olarak karşılaştır; aldığın test USDC iadenin ödeme günündeki ve bugünkü lira karşılığını gör.",
        },
        {
          title: "Ödeme anında bildirim",
          body: "Onaylanan düşüş cüzdanına test USDC olarak ödendiğinde telefonuna bildirim gelir; dokunduğunda İadeler sekmesi açılır.",
        },
      ],
      coingeckoCredit: "Kur verisi: CoinGecko",
      setup: {
        title: "Android ve Seeker kurulumu",
        body: "Güncel bir paketlenmiş APK henüz yayınlanmadı. Uygulamayı kaynak koddan kurma ve emülatörde çalıştırma adımları GitHub’daki mobil rehberde; yeni paketler çıktıkça sürümler sayfasına eklenir.",
        readmeLink: "Android kurulum rehberi",
        releasesLink: "GitHub sürümleri",
        demoLink: "Demo mağazada dene",
        webLink: "Web panelini aç",
      },
    },
    how: {
      title: "Nasıl çalışır",
      steps: [
        {
          title: "Alışverişini paylaş",
          body: "Seeker veya Android’de ürünü mağaza uygulamasından CashDiff ile paylaş ya da demo mağazanın sipariş sayfasında “CashDiff uygulamasında koru” düğmesine dokun; masaüstünde ise Chrome eklentisiyle sipariş sayfasında “Korumaya al” düğmesine tıkla. Ajan fiyatı mağazada doğrulayıp korumayı Solana’ya yazar.",
        },
        {
          title: "30 gün izleriz",
          body: "Fiyat düşer ve onay süresi boyunca düşük kalırsa ilk onaylanan düşüş ödeme hakkı kazanır. Normal kural 24 saattir; birkaç saatlik gece dalgalanmaları sayılmaz.",
        },
        {
          title: "Fark cüzdanına gelir",
          body: "Fark, ödeme anındaki kurla USDC’ye (devnet’te test USDC) çevrilip cüzdanına gönderilir ve Android’de bildirim alırsın. Devnet’te alışveriş başına en fazla 5 test USDC. Mobilde cüzdanınla giriş yapabilir, web panelinde Phantom bağlayabilir veya Google/e-postayla cüzdan açabilirsin.",
        },
      ],
      chart: {
        label: "30 günlük bir fiyat grafiği: birkaç saatlik gece düşüşü ödenmez, 24 saat süren ilk düşüş ödenir.",
        paid: "Ödediğin fiyat",
        shortDip: "Birkaç saat: ödenmez",
        held: "24 saat",
        payout: "Ödenir",
        start: "Alış",
        end: "30. gün",
      },
      why: {
        title: "Neden 24 saat?",
        body: "Vatan ve MediaMarkt’ta birçok ürün yalnızca gece yarısı daha ucuz görünüyor ve sabah eski fiyatına dönüyor. 24 saat kuralı bu dalgalanmalara ödeme yapmaz. Gerçek bir düşüş ertesi gün de orada olur ve ilk onaylanan düşüş tutarı üzerinden ödenir.",
        devnetGap: (gap: string) =>
          `Devnet demo ortamında bu onay aralığı hızlı test için şu an ${gap} olarak ayarlı; normal kullanımda 24 saat geçerlidir.`,
        normalGap: (gap: string) => `Devnet havuzunda şu anki onay aralığı: ${gap}.`,
        offlineGap:
          "Devnet test ortamında onay aralığı demo için kısaltılabilir; güncel değeri havuz sayfasında görebilirsin.",
        poolLink: "Havuz kurallarını gör",
      },
    },
    video: {
      title: "Eklenti ve panel demosu",
      note: "Bu video masaüstü Chrome eklentisi ve web paneli akışını gösterir. Seeker ve Android uygulaması yukarıda yer alır.",
      soon: "Eklenti demo videosu yakında burada olacak.",
      frameTitle: "CashDiff Chrome eklentisi ve web paneli demo videosu",
    },
    tryIt: {
      title: "Kendin dene",
      mobile: {
        name: "Seeker ve Android",
        body: "Mağaza uygulamasından paylaş, Mobile Wallet Adapter ile e-postasız giriş yap, CoinGecko lira/dolar grafiğini ve ödeme bildirimlerini gör. Güncel APK henüz yok; kurulum adımları rehberde.",
        link: "Mobil kurulum rehberi",
      },
      demo: {
        name: "Demo mağaza",
        body: "Gerçek bir mağaza gibi çalışır. Yönetici fiyatı düşürünce indirim sayfada görünür ve devnet test aralığına göre koruma devreye girer.",
        link: "Demo mağazayı aç",
      },
      app: {
        name: "Web paneli",
        body: "Masaüstünde korunan alışverişlerin, fiyat grafikleri, düşüş durumu ve ödemelerin. Phantom bağla ya da Google veya e-postayla yeni bir cüzdan aç.",
        link: "Paneli aç",
      },
      extension: {
        name: "Chrome eklentisi",
        body: "Yalnızca masaüstü tarayıcılar için; Android’de CashDiff uygulamasını kullan. Kodu indir, chrome://extensions sayfasında Geliştirici modunu aç, “Paketlenmemiş öğe yükle” ile “extension” klasörünü seç.",
        link: "Kurulum adımları",
      },
    },
    numbers: {
      title: "Rakamlar",
      dataTitle: "Gerçek mağazalarda ölçtük",
      data: [
        ["Fiyatı 3 gün içinde düşen alışveriş", "%23"],
        ["Bunlardan bir gün içinde geri çıkan", "yaklaşık yarısı"],
        ["CashDiff’in ödeme yaptığı alışveriş", "%4–5"],
        ["Alışveriş başına ödeme maliyeti", "fiyatın %0,06–0,10’u"],
      ],
      dataNote:
        "Vatan ve MediaMarkt’ta 79 ürün, 14–20 Kasım arasında yaklaşık 6 günlük fiyat verisi; ajanın ödeme kuralları bu veride yeniden oynatıldı. 30 günde oranlar daha yüksek olur, bu rakamları alt sınır olarak oku.",
      liveTitle: "Havuz, şu an",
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
      liveNote: "Solana devnet’ten okundu.",
      offlineBody: "Devnet RPC şu an yanıt vermedi. Temel kurallar aşağıda; canlı rezerv ve kur için havuz sayfasına geçebilirsin.",
      offlineRules: [
        ["İzleme süresi", "30 gün"],
        ["Normal onay aralığı", "24 saat (devnet’te kısaltılabilir)"],
        ["Ödeme üst sınırı", "5 test USDC"],
      ],
      poolLink: "Havuzun ayrıntıları",
    },
    judges: {
      title: "Jüri için",
      model: {
        title: "İş modeli",
        body: "Kullanıcıya ücretsiz. Mağaza, CashDiff bağlantısıyla gelen satış için komisyon öder; komisyon havuza girer ve ödemeleri karşılar. Ölçtüğümüz ödeme maliyeti fiyatın yaklaşık binde biri: komisyonun karşılaması gereken tutar bu.",
      },
      solana: {
        title: "Solana ve Seeker üzerinde",
        body: "Devnet’te çalışan Anchor programı, Mobile Wallet Adapter + Sign In With Solana ile cüzdan tabanlı mobil giriş ve CoinGecko destekli lira/dolar karşılaştırması. Ajan fiyatları zincire imzalayarak yazar; onay aralığıyla doğrulanan ilk düşük fiyatta (normalde 24 saat, devnet’te demo için daha kısa) program havuzdan cüzdana en fazla 5 test USDC öder.",
        program: "Program",
        explorer: "Explorer’da gör",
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
          q: "Seeker veya Android uygulamasını nasıl denerim?",
          a: "Henüz güncel bir APK dosyası yayınlanmadı. Uygulamayı kaynak koddan kurma ve emülatörde çalıştırma adımları GitHub’daki mobil rehberde yer alır; paketlenen sürümler çıktıkça GitHub Sürümler sayfasına eklenir.",
        },
        {
          q: "Android uygulamasında demo mağazayı nasıl denerim?",
          a: "Uygulamada Alışverişler sekmesindeki “Demo mağazadan al” ile demo mağazayı aç ve bir demo siparişi ver (gerçek ödeme alınmaz). Sipariş sayfasındaki “CashDiff uygulamasında koru” düğmesine dokununca uygulama “Alışverişi koru” ekranında ürün, fiyat ve sipariş numarası dolu olarak açılır. Chrome eklentisi yalnızca masaüstü içindir.",
        },
        {
          q: "CashDiff ücretli mi?",
          a: "Hayır, kullanıcı için ücretsiz. Mağaza, CashDiff üzerinden gelen satış için komisyon öder; bu komisyon havuza girer ve ödemeleri karşılar.",
        },
        {
          q: "Şu an gerçek para mı ödüyor?",
          a: "Henüz değil. CashDiff şu an Solana devnet’te, alışveriş başına en fazla 5 test USDC ile çalışıyor. Tüm akışı demo mağazada deneyebilirsin. Gerçek mağazalarda açıldığında bekleme listesine haber vereceğiz.",
        },
        {
          q: "Hangi mağazalarda çalışıyor?",
          a: "Şimdilik Vatan Bilgisayar, MediaMarkt ve demo mağazada. Trendyol, Hepsiburada ve diğerleri henüz desteklenmiyor.",
        },
        {
          q: "Fiyat düştü. Ne zaman ödenir?",
          a: "Normal kuralda fiyatın alıştan sonraki 30 gün içinde düşmesi ve en az 24 saat düşük kalması gerekir. Devnet demo ortamında bu onay aralığı hızlı test için kısaltılabilir (güncel değer havuz sayfasında görünür). Ajan düşüşü ikinci kez onayladığında program farkı test USDC olarak hemen cüzdanına gönderir ve Android’de bildirim alırsın.",
        },
        {
          q: "Ne kadar geri alırım? En düşük fiyat mı ödenir?",
          a: "Hayır, 30 günün en düşük fiyatı değil; onay aralığını geçen ilk düşüşteki fiyat ile ödediğin fiyat arasındaki fark ödenir. Fark ödeme anındaki kurla USDC’ye çevrilir, alışveriş başına bir kez ve devnet’te en fazla 5 test USDC ödenir. Fiyat sonradan daha da düşerse ikinci ödeme yapılmaz.",
        },
        {
          q: "Mobilde ve web’de nasıl giriş yaparım?",
          a: "Seeker ve Android uygulamasında Mobile Wallet Adapter ve Sign In With Solana ile doğrudan cüzdanınla giriş yaparsın; e-posta gerekmez ve 0 SOL ile çalışır. Web panelinde ise Phantom bağlayabilir veya Google ya da e-postanla yeni bir cüzdan açabilirsin.",
        },
        {
          q: "CoinGecko verisi ne işe yarıyor?",
          a: "Android uygulamasında ürün fiyatlarını hem lira hem dolar cinsinden gösterir; fiyatın gerçekten mi düştüğünü yoksa sadece liranın mı değer kaybettiğini görmeni sağlar. İadeler ekranında ise USDC iadenin ödeme günündeki ve bugünkü lira karşılığını gösterir.",
        },
        {
          q: "Biri yanlış fiyat yazıp para alabilir mi?",
          a: "Hayır. Fiyatı ajan mağazanın sayfasından kendisi okur. Yazdığın fiyat onunkinden belirgin şekilde farklıysa (yaklaşık %2'den fazla) koruma açılmaz. Düşüş de belirlenen onay aralığıyla iki kez doğrulanmalıdır.",
        },
        {
          q: "Hangi bilgilerimi saklıyorsunuz?",
          a: "Web girişinde e-postanı (mobilde yalnızca cüzdan adresini), korumalar için ürünü, fiyatı, tarihi ve cüzdan adresini saklarız. Koruma kaydında sipariş numaranı saklamayız; yalnızca aynı sipariş iki kez korunmasın diye bir özetini tutarız. (Demo mağaza kendi siparişlerini numarasıyla kaydeder.) Android’de bildirimleri açarsan bildirim jetonunu da saklarız.",
        },
      ],
    },
    feedback: {
      title: "Aradığını bulamadın mı?",
      body: "Bir fikir, bir hata ya da bir soru: bize yaz. Her mesajı okuyoruz.",
      kindLabel: "Ne hakkında?",
      kinds: { idea: "Fikir", bug: "Hata", question: "Soru" },
      messageLabel: "Mesajın",
      placeholders: {
        idea: "Örneğin: Trendyol’u da desteklesin.",
        bug: "Ne oldu, nerede oldu? Örneğin: Panelde grafik boş görünüyor.",
        question: "Merak ettiğini yaz.",
      },
      emailLabel: "E-posta",
      optional: "(isteğe bağlı)",
      emailPlaceholder: "sen@ornek.com",
      emailHint: "Yalnızca cevap istersen yaz. E-postanı sadece bu mesaja cevap vermek için kullanırız.",
      send: "Gönder",
      sending: "Gönderiliyor…",
      done: "Teşekkürler, mesajın bize ulaştı.",
      doneWithEmail: "Teşekkürler, mesajın bize ulaştı. Gerekirse e-postayla döneceğiz.",
      again: "Bir mesaj daha yaz",
      errors: {
        invalid_request: "Geçersiz istek.",
        bad_kind: "Fikir, hata ya da sorudan birini seç.",
        too_short: "Mesajın biraz kısa. Birkaç kelime daha yaz.",
        too_long: "Mesajın çok uzun. 2000 karakterin altına indir.",
        invalid_email: "E-posta adresi geçersiz görünüyor. Boş da bırakabilirsin.",
        not_open: "Geri bildirim şu an kapalı. Lütfen biraz sonra tekrar dene.",
        server_error: "Bir şeyler ters gitti. Lütfen tekrar dene.",
        offline: "Sunucuya ulaşılamadı. Bağlantını kontrol edip tekrar dene.",
      } satisfies Record<FeedbackSendError, string>,
    },
    join: {
      title: "Haberdar ol",
      body: "CashDiff gerçek mağazalarda açıldığında ilk sen duy.",
    },
    footer: {
      made: "Solana devnet üzerinde fiyat düşüşü koruması.",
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
      placeholder: "sen@ornek.com",
      join: "Bekleme listesine katıl",
      joining: "Ekleniyor…",
      consent: "E-postanı yalnızca CashDiff açıldığında haber vermek için kullanırız. İstediğin zaman silmemizi isteyebilirsin.",
      done: "Listedesin. CashDiff açıldığında sana e-posta göndereceğiz.",
      errors: {
        invalid_request: "Geçersiz istek.",
        invalid_email: "Lütfen geçerli bir e-posta adresi gir.",
        consent_required: "Devam etmek için kutuyu işaretle.",
        not_open: "Bekleme listesi henüz açık değil. Lütfen biraz sonra tekrar dene.",
        server_error: "Bir şeyler ters gitti. Lütfen tekrar dene.",
        offline: "Sunucuya ulaşılamadı. Bağlantını kontrol edip tekrar dene.",
      } satisfies Record<WaitlistError, string>,
    },
  },
  en: {
    switchLabel: "Language",
    nav: {
      label: "Page sections",
      menu: "Menu",
      seeker: "Seeker & Android",
      how: "How it works",
      try: "Try it",
      numbers: "Numbers",
      faq: "FAQ",
      judges: "For judges",
      app: "Dashboard",
      pool: "Pool",
    },
    hero: {
      eyebrow: "Solana Seeker · Android · Web",
      title: "Price dropped? Get the diff.",
      lead: "Shop on your phone or desktop; if the price drops within 30 days, CashDiff pays the difference to your Solana wallet in USDC (test USDC on devnet for now). CoinGecko data shows whether the price really fell or only the lira moved.",
      androidCta: "Seeker & Android",
      tryDemo: "Try the demo store",
      openApp: "Open web dashboard",
      devnet: "Running on Solana devnet, capped at 5 test USDC per purchase for now.",
      receipt: {
        paid: "You paid",
        qualifying: "Confirmed lower price",
        diff: "Difference",
        usdc: (usdc: string) => `≈ ${usdc} to your wallet`,
        caption: "Example: paid on the first qualifying drop within 30 days (5 test USDC cap).",
      },
    },
    liveStrip: {
      label: "Live devnet pool summary",
      reserves: "Reserves",
      active: "Active",
      paid: "Paid out",
      rate: "Live rate",
      devnetGap: (gap: string) => `Devnet demo interval: ${gap} (24 hours normally)`,
      normalGap: (gap: string) => `Confirmation interval: ${gap}`,
      offline: "Live devnet pool stats are temporarily unavailable. Check the pool page for live rates and rules.",
      poolLink: "View pool",
    },
    seeker: {
      title: "Seeker & Android",
      lead: "Shoppers in Turkey buy inside store apps on their phones. CashDiff’s Android app is built for Solana Seeker and Android: share a purchase from a store app, sign in with your wallet, and get a push alert when your refund arrives.",
      features: [
        {
          title: "Share from store apps",
          body: "Open a product in Vatan or MediaMarkt and tap Share to CashDiff, or paste the product link in the app. In the demo store, “Protect it in the CashDiff app” on the order page brings you back to the app with the details filled in.",
        },
        {
          title: "Wallet sign-in, no email",
          body: "Mobile Wallet Adapter and Sign In With Solana make your wallet your account. Signing is free with 0 SOL. Seeker Genesis Token holders get a badge in Settings.",
        },
        {
          title: "Lira and dollar context",
          body: "Compare product prices in TRY and USD over time, and see what each test USDC refund was worth in lira on payout day versus today.",
        },
        {
          title: "Push alert on payout",
          body: "When a confirmed drop pays test USDC into your wallet, Android sends a push notification that opens straight to your Refunds tab.",
        },
      ],
      coingeckoCredit: "Data by CoinGecko",
      setup: {
        title: "Run on Android & Seeker",
        body: "A current packaged APK isn’t published yet. Build and emulator instructions are in the mobile guide on GitHub, and packaged builds appear on the GitHub releases list as they ship.",
        readmeLink: "Android setup guide",
        releasesLink: "GitHub releases",
        demoLink: "Try the demo store",
        webLink: "Open web dashboard",
      },
    },
    how: {
      title: "How it works",
      steps: [
        {
          title: "Share your purchase",
          body: "On Seeker or Android, share the product from the store app to CashDiff, or tap “Protect it in the CashDiff app” on the demo store’s order page; on desktop, click “Protect” on the order page with the Chrome extension. The agent verifies the store price and writes the protection to Solana.",
        },
        {
          title: "We watch for 30 days",
          body: "If the price drops and holds across the confirmation interval, the first qualifying drop triggers a payout. Normally that interval is 24 hours so brief midnight dips don’t count.",
        },
        {
          title: "The difference lands in your wallet",
          body: "Converted to USDC (test USDC on devnet) at the payout-time rate and sent straight to your wallet, with a push alert on Android. Up to 5 test USDC per purchase on devnet. Sign in with your wallet on mobile, or use Phantom, Google or email on the web dashboard.",
        },
      ],
      chart: {
        label: "A 30-day price chart: a short night-time dip isn’t paid, the first drop that holds for 24 hours is.",
        paid: "What you paid",
        shortDip: "A few hours: not paid",
        held: "24 hours",
        payout: "Paid",
        start: "Bought",
        end: "Day 30",
      },
      why: {
        title: "Why 24 hours?",
        body: "At Vatan and MediaMarkt, many products only look cheaper around midnight and are back to the old price by morning. The 24-hour rule skips those swings. A real drop is still there the next day, and payout uses that first qualifying price.",
        devnetGap: (gap: string) =>
          `On devnet, this confirmation interval is currently ${gap} for quick demo testing; in normal use it is 24 hours.`,
        normalGap: (gap: string) => `Current devnet pool confirmation interval: ${gap}.`,
        offlineGap:
          "On devnet, this confirmation interval may be shortened for demo testing; check the pool page for the live setting.",
        poolLink: "See pool rules",
      },
    },
    video: {
      title: "Extension & web demo",
      note: "This video shows the desktop Chrome extension and web dashboard flow. See the Seeker & Android section above for the mobile app.",
      soon: "The extension demo video will appear here.",
      frameTitle: "CashDiff Chrome extension and web dashboard demo video",
    },
    tryIt: {
      title: "Try it yourself",
      mobile: {
        name: "Seeker & Android",
        body: "Share from store apps, sign in with Mobile Wallet Adapter with no email, view CoinGecko TRY/USD history and receive push alerts on payout. No current APK download yet — setup steps are in the mobile guide.",
        link: "Mobile setup guide",
      },
      demo: {
        name: "Demo store",
        body: "Works like a real shop. When the admin lowers a price, the discount shows on the page and the protection triggers on the devnet demo interval.",
        link: "Open the demo store",
      },
      app: {
        name: "Web dashboard",
        body: "Desktop view of your protected purchases, price charts, drop progress and payouts. Connect Phantom or open a wallet with Google or email.",
        link: "Open the dashboard",
      },
      extension: {
        name: "Chrome extension",
        body: "Desktop browsers only; on Android, use the CashDiff app. Download the code, turn on Developer mode at chrome://extensions, click “Load unpacked” and pick the “extension” folder.",
        link: "Install steps",
      },
    },
    numbers: {
      title: "Numbers",
      dataTitle: "Measured on real stores",
      data: [
        ["Purchases whose price drops within 3 days", "23%"],
        ["Of those, back up within a day", "about half"],
        ["Purchases CashDiff pays out on", "4–5%"],
        ["Payout cost per purchase", "0.06–0.10% of the price"],
      ],
      dataNote:
        "79 products at Vatan and MediaMarkt, about 6 days of prices between 14 and 20 November, replayed through the agent’s own payout rules. Over 30 days the rates are higher, so read these as floors.",
      liveTitle: "The pool, right now",
      live: {
        reserves: "Reserves",
        active: "Active protections",
        paid: "Paid out",
        rate: "Live rate",
        gap: "Devnet confirmation gap",
        cap: "Payout cap",
        testers: "Testers",
      },
      capValue: "5 test USDC",
      ratePerUsdc: (tl: string) => `${tl} = 1 USDC`,
      liveNote: "Read from Solana devnet.",
      offlineBody:
        "The devnet RPC didn’t respond just now. Core rules are below; check the pool page for live reserves and rates.",
      offlineRules: [
        ["Watch window", "30 days"],
        ["Normal confirmation gap", "24 hours (shorter on devnet)"],
        ["Payout cap", "5 test USDC"],
      ],
      poolLink: "Pool details",
    },
    judges: {
      title: "For judges",
      model: {
        title: "Business model",
        body: "Free for shoppers. Stores pay a commission on sales that come through a CashDiff link; it goes into the pool and covers the payouts. The payout cost we measured is about a tenth of a percent of the price: that’s what the commission has to cover.",
      },
      solana: {
        title: "Built on Solana & Seeker",
        body: "An Anchor program on devnet, wallet-first mobile sign-in via Mobile Wallet Adapter + Sign In With Solana, and CoinGecko TRY/USDC context. The agent writes signed prices on-chain; once the first qualifying lower price holds across the confirmation gap (24h normally, shorter on devnet), the program pays up to 5 test USDC straight from the pool to the wallet.",
        program: "Program",
        explorer: "View on Explorer",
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
      title: "Questions",
      items: [
        {
          q: "How do I try the Seeker / Android app?",
          a: "A current APK download isn’t published yet. Build and emulator steps are in the mobile README on GitHub, and packaged builds are added to GitHub Releases as they ship.",
        },
        {
          q: "How do I try the demo store in the Android app?",
          a: "In the app’s Purchases tab, tap “Buy from the demo store” and place a demo order (no real payment is taken). On the order page, tap “Protect it in the CashDiff app” and the app opens “Protect a purchase” with the product, price and order number filled in. The Chrome extension is for desktop only.",
        },
        {
          q: "Does CashDiff cost anything?",
          a: "No, it’s free for shoppers. The store pays a commission on sales that come through CashDiff; that commission goes into the pool and covers the payouts.",
        },
        {
          q: "Does it pay real money yet?",
          a: "Not yet. CashDiff runs on Solana devnet with test USDC, capped at 5 test USDC per purchase. You can try every step in the demo store. We’ll tell the waitlist when it opens on real stores.",
        },
        {
          q: "Which stores does it work with?",
          a: "Vatan Bilgisayar, MediaMarkt and the demo store for now. Trendyol, Hepsiburada and others aren’t supported yet.",
        },
        {
          q: "The price dropped. When do I get paid?",
          a: "Normally, when the price drops within 30 days and stays down for at least 24 hours. On devnet, this confirmation interval can be shortened for demo testing (see the pool page for the live value). When the agent confirms the drop the second time, the program sends test USDC straight to your wallet and Android sends a push notification.",
        },
        {
          q: "How much do I get back? Is it the lowest price?",
          a: "It’s the difference between what you paid and the first qualifying lower price that holds across the confirmation interval — not necessarily the lowest price over 30 days. Converted to USDC at payout time, once per purchase, up to 5 test USDC on devnet. Further drops later don’t trigger a second payout.",
        },
        {
          q: "How do I sign in on mobile and web?",
          a: "On Seeker and Android, Mobile Wallet Adapter and Sign In With Solana make your wallet your account — no email needed, and it works with 0 SOL. On the web dashboard, connect Phantom or open a wallet with Google or email.",
        },
        {
          q: "What is the CoinGecko data used for?",
          a: "In the Android app, CoinGecko TRY/USDC history shows product prices in both lira and dollars so you can tell whether a price truly changed or only the lira moved, plus what each USDC refund is worth in lira today versus payout day.",
        },
        {
          q: "Can someone type a fake price and get paid?",
          a: "No. The agent reads the price from the store’s page itself. If the price you enter is off by more than about 2%, the purchase isn’t protected. A drop also has to be attested twice across the confirmation interval.",
        },
        {
          q: "What do you keep about me?",
          a: "Your email on web sign-in (on mobile, only your wallet address), and for each protection the product, price, date and wallet address. Protection records don’t keep your order number, only a fingerprint so the same order can’t be protected twice. (The demo store keeps its own orders with their numbers.) If you enable notifications on Android, we also store your push token.",
        },
      ],
    },
    feedback: {
      title: "Didn’t find your answer?",
      body: "An idea, a bug or a question: write to us. We read every message.",
      kindLabel: "What’s it about?",
      kinds: { idea: "Idea", bug: "Bug", question: "Question" },
      messageLabel: "Your message",
      placeholders: {
        idea: "For example: support Trendyol too.",
        bug: "What happened, and where? For example: the chart on the dashboard is empty.",
        question: "Ask us anything.",
      },
      emailLabel: "Email",
      optional: "(optional)",
      emailPlaceholder: "you@example.com",
      emailHint: "Only if you’d like an answer. We use it just to reply to this message.",
      send: "Send",
      sending: "Sending…",
      done: "Thanks, we got your message.",
      doneWithEmail: "Thanks, we got your message. We’ll email you if we need to.",
      again: "Write another one",
      errors: {
        invalid_request: "Invalid request.",
        bad_kind: "Pick an idea, a bug or a question.",
        too_short: "That’s a bit short. Add a few more words.",
        too_long: "That’s too long. Keep it under 2,000 characters.",
        invalid_email: "That email doesn’t look right. You can leave it empty too.",
        not_open: "Feedback is closed right now. Please try again soon.",
        server_error: "Something went wrong. Please try again.",
        offline: "Couldn’t reach the server. Check your connection and try again.",
      } satisfies Record<FeedbackSendError, string>,
    },
    join: {
      title: "Stay in the loop",
      body: "Be the first to hear when CashDiff opens on real stores.",
    },
    footer: {
      made: "Price-drop protection on Solana devnet.",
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
      placeholder: "you@example.com",
      join: "Join the waitlist",
      joining: "Joining…",
      consent: "We only use your email to tell you when CashDiff launches. You can ask us to delete it anytime.",
      done: "You’re on the list. We’ll email you when CashDiff opens.",
      errors: {
        invalid_request: "Invalid request.",
        invalid_email: "Please enter a valid email address.",
        consent_required: "Please tick the box to continue.",
        not_open: "The waitlist isn’t open yet. Please try again soon.",
        server_error: "Something went wrong. Please try again.",
        offline: "Couldn’t reach the server. Check your connection and try again.",
      } satisfies Record<WaitlistError, string>,
    },
  },
} as const;

export type Copy = (typeof copy)[Lang];
