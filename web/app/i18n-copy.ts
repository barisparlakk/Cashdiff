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
  window.location.reload();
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
      footerLabel: "Alt menü",
      menu: "Menü",
      home: "Ana sayfa",
      start: "Başla",
      how: "Nasıl çalışır",
      faq: "SSS",
      about: "Arka planda",
      app: "Panel",
      pool: "Havuz",
    },
    hero: {
      title: "Fiyat düşerse, farkı cebine.",
      lead: "Telefonundan ya da masaüstünden alışveriş yap. 30 gün içinde fiyat düşer ve düşük kalırsa CashDiff farkı USDC olarak Solana cüzdanına öder; form doldurmak, talep açmak yok. Şimdilik devnet’te test USDC.",
      androidCta: "Seeker ve Android",
      tryDemo: "Demo mağazada dene",
      openApp: "Web panelini aç",
      devnet: "Şu an Solana devnet’te, alışveriş başına en fazla 5 test USDC ile çalışıyor.",
      receipt: {
        paid: "Ödediğin",
        qualifying: "Onaylanan yeni fiyat",
        diff: "Fark",
        usdc: (usdc: string) => `≈ ${usdc} cüzdanına`,
        caption: (_rate: string) => "Örnek: 30 gün içinde ilk onaylanan düşüşe göre ödenir (üst sınır 5 test USDC).",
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
      features: [
        {
          title: "Mağaza uygulamasından paylaş",
          short: "Ürünü Vatan veya MediaMarkt uygulamasından CashDiff ile paylaş.",
        },
        {
          title: "Cüzdanla giriş, e-posta yok",
          short: "Cüzdanınla giriş yap, e-posta gerekmez.",
        },
        {
          title: "Lira ve dolar bağlamı",
          short: "Fiyatı ve iadeni lira ve dolar olarak gör.",
        },
        {
          title: "Ödeme anında bildirim",
          short: "Ödeme gelince telefonuna bildirim düşer.",
        },
      ],
      coingeckoCredit: "Kur verisi: CoinGecko",
      releasesLink: "GitHub’daki sürümler",
    },
    teasers: {
      rules: "24 saat kuralını incele",
      setup: "Android kurulumuna git",
      start: "Demo mağazada ödeme yapmadan dene. Telefon ve bilgisayar için kurulum adımlarını rehberde bulabilirsin.",
      guide: "Başlangıç rehberini aç",
      questions: "Soruların mı var?",
      faqLink: "Sık sorulan sorulara göz at",
      stores: "Mağazan için pilot uygulama mı düşünüyorsun?",
      storesLink: "Bize yaz",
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
        body: "Vatan ve MediaMarkt’ta birçok ürün yalnızca gece yarısı daha ucuz görünüyor ve sabah eski fiyatına dönüyor. 24 saat kuralı bu dalgalanmalara ödeme yapmaz. Gerçek bir düşüş ertesi gün de devam eder ve ilk onaylanan düşüş tutarı üzerinden ödenir.",
        devnetGap: (gap: string) =>
          `Devnet demo ortamında bu onay aralığı hızlı test için şu an ${gap} olarak ayarlı; normal kullanımda 24 saat geçerlidir.`,
        normalGap: (gap: string) => `Devnet havuzunda şu anki onay aralığı: ${gap}.`,
        offlineGap:
          "Devnet demosunda iki kontrol arasında 20 saniye beklenir. Güncel ayarı havuz sayfasında görebilirsin.",
        poolLink: "Havuz kurallarını gör",
      },
    },
    tryIt: {
      title: "CashDiff’i nasıl denemek istersin?",
      lead: "İlk kez deniyorsan demo mağazadan başla. CashDiff, Solana devnet’te alışveriş başına en fazla 5 test USDC öder.",
      mobile: {
        name: "Seeker ve Android",
        status: "Kaynak koddan · APK yok",
        body: "Mağaza uygulamasından ürün paylaşarak fiyatını takip et.",
        steps: [
          "Projeyi GitHub’dan klonla. Node 20 veya üzerini, JDK 17’yi ve Android SDK’yı kur. mobile/ klasöründe .env.example dosyasını .env olarak kopyala; derleme için projenin herkese açık Supabase URL’si ile anon anahtarı gerekir, ikisi de .env.example içinde yazıyor.",
          "npm install komutunu çalıştır. Rehberdeki adımlarla emülatörü başlatıp test cüzdanını kur, ardından npm run android komutunu çalıştır.",
          "Ayarlar’da “Cüzdanla giriş yap” düğmesine dokun. Cüzdanında SOL olması gerekmez.",
          "Ürünü CashDiff ile paylaş. Ödediğin tutarı, sipariş numarasını ve tarihi girip onayla.",
        ],
        note: "Bu yol, APK yayımlanana kadar geliştiriciler ve test edenler içindir.",
        link: "Android kurulum rehberi",
      },
      demo: {
        name: "Demo mağaza",
        status: "Kullanıma açık",
        body: "Gerçek ödeme yapmadan bir siparişi korumaya al.",
        steps: [
          "CashDiff uygulamasında “Demo mağazadan al”a dokun. Masaüstünde Chrome eklentisi kartına bak, sonra aşağıdaki bağlantıdan mağazayı aç.",
          "Bir ürün seç ve demo siparişini tamamla.",
          "Sipariş sayfasında “CashDiff uygulamasında koru”ya dokunup “Alışverişi koru” ekranındaki bilgileri onayla. Masaüstünde “Korumaya al”a tıkla.",
          "Canlı demolarda fiyatı CashDiff ekibi düşürür; yönetici paneli parolalıdır. Düşüşten sonra CashDiff fiyatı iki kez kontrol eder. Kontroller arasında normalde 24 saat, devnet demosunda 20 saniye geçer. Korumayı web panelinden izleyebilirsin.",
        ],
        link: "Demo mağazayı aç",
      },
      app: {
        name: "Web paneli",
        status: "Kullanıma açık",
        body: "Korunan alışverişlerini, fiyat grafiklerini ve ödemelerini gör.",
        steps: [
          "Paneli aç ve e-postana gelen tek kullanımlık kodla giriş yap.",
          "Phantom cüzdanını bağla veya Google hesabınla ya da e-postanla yeni bir cüzdan aç.",
          "Alışverişlerinin fiyat grafiklerini incele. Ödeme yapıldıysa işlemi Solana Explorer’da görüntüle.",
        ],
        link: "Paneli aç",
      },
      extension: {
        name: "Chrome eklentisi",
        status: "Yalnızca masaüstü · Web Mağazası’nda yok",
        body: "Demo siparişini Chrome’da korumaya al. Android’de CashDiff uygulamasını kullan.",
        steps: [
          "Projeyi GitHub’dan indirip arşivi aç. Chrome’da chrome://extensions sayfasını açıp Geliştirici modunu etkinleştir.",
          "“Paketlenmemiş öğe yükle” düğmesine tıkla ve extension/ klasörünü seç.",
          "CashDiff simgesini sabitle ve tıkla. E-postana gelen kodla giriş yapıp Solana cüzdan adresini kaydet.",
          "Aşağıdaki bağlantıdan demo mağazayı aç, sipariş ver ve onay sayfasında “Korumaya al”a tıkla.",
        ],
        link: "GitHub’da kurulumu gör",
      },
    },
    numbers: {
      title: "Rakamlar",
      dataTitle: "Gerçek mağazalarda ölçtük",
      facts: [
        ["Fiyatı 3 gün içinde düşen alışveriş", "%23"],
        ["Bunlardan bir gün içinde geri çıkan", "yaklaşık yarısı"],
        ["CashDiff’in ödeme yaptığı alışveriş", "%4–5"],
        ["Alışveriş başına ödeme maliyeti", "fiyatın %0,06–0,10’u"],
      ],
      dataNote:
        "Vatan ve MediaMarkt’ta 79 ürün, 14–20 Kasım arasında yaklaşık 6 günlük fiyat verisi; ajanın ödeme kuralları bu veriye uygulandı. 30 günde oranlar daha yüksek olur, bu rakamları alt sınır olarak oku.",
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
      offlineBody: "Canlı devnet verileri şu an alınamıyor. Güncel rezerv ve kur için havuz sayfasına bakabilirsin.",
      offlineRules: [
        ["İzleme süresi", "30 gün"],
        ["Normal onay aralığı", "24 saat (devnet’te kısaltılabilir)"],
        ["Ödeme üst sınırı", "5 test USDC"],
      ],
      poolLink: "Havuzun ayrıntıları",
    },
    judges: {
      title: "Arka planda",
      model: {
        title: "İş modeli",
        body: "Kullanıcıya ücretsiz. Plan: mağaza, CashDiff bağlantısıyla gelen satış için komisyon öder; komisyon havuza girer ve ödemeleri karşılar. Bugün komisyonlar devnet’te simüle ediliyor. Ölçtüğümüz ödeme maliyeti fiyatın yaklaşık binde biri: komisyonun karşılaması gereken tutar bu.",
        pilot: "Mağazanda pilot uygulama başlatmak için bize yaz.",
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
          a: "Henüz güncel bir APK dosyası yayımlanmadı. Uygulamayı kaynak koddan kurma ve emülatörde çalıştırma adımları GitHub’daki mobil rehberde yer alır; paketlenen sürümler çıktıkça GitHub Sürümler sayfasına eklenir.",
        },
        {
          q: "Android uygulamasında demo mağazayı nasıl denerim?",
          a: "Uygulamada Alışverişler sekmesindeki “Demo mağazadan al” ile demo mağazayı aç ve bir demo siparişi ver (gerçek ödeme alınmaz). Sipariş sayfasındaki “CashDiff uygulamasında koru” düğmesine dokununca uygulama “Alışverişi koru” ekranında ürün, fiyat ve sipariş numarası dolu olarak açılır. Chrome eklentisi yalnızca masaüstü içindir.",
        },
        {
          q: "CashDiff ücretli mi?",
          a: "Hayır, kullanıcı için ücretsiz. Plan: mağaza, CashDiff üzerinden gelen satış için komisyon öder; bu komisyon havuza girer ve ödemeleri karşılar. Bugün komisyonlar devnet’te simüle ediliyor.",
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
          a: "Seeker ve Android uygulamasında Mobile Wallet Adapter ve Sign In With Solana ile doğrudan cüzdanınla giriş yaparsın. E-posta gerekmez ve 0 SOL ile çalışır. Web paneline e-postana gelen kodla giriş yaptıktan sonra Phantom bağlayabilir veya Google ya da e-postanla yeni bir cüzdan açabilirsin.",
        },
        {
          q: "CoinGecko verisi ne işe yarıyor?",
          a: "Android uygulamasında ürün fiyatlarını hem lira hem dolar cinsinden gösterir; fiyatın gerçekten mi düştüğünü yoksa sadece liranın mı değer kaybettiğini görmeni sağlar. İadeler ekranında ise USDC iadenin ödeme günündeki ve bugünkü lira karşılığını gösterir.",
        },
        {
          q: "Biri yanlış fiyat yazıp para alabilir mi?",
          a: "Hayır. Fiyatı ajan mağazanın sayfasından kendisi okur. Yazdığın fiyat onunkinden belirgin şekilde farklıysa (yaklaşık %2’den fazla) koruma açılmaz. Düşüş de belirlenen onay aralığıyla iki kez doğrulanmalıdır.",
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
      made: "Solana devnet üzerinde fiyat düşüşü koruması. Dev3pack’te ‘Best App Overall on Solana’ ödülü, Kasım 2026.",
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
      label: "Main navigation",
      footerLabel: "Footer",
      menu: "Menu",
      home: "Home",
      start: "Get started",
      how: "How it works",
      faq: "FAQ",
      about: "Under the hood",
      app: "Dashboard",
      pool: "Pool",
    },
    hero: {
      title: "Price dropped? Get the diff.",
      lead: "Shop on your phone or desktop. If the price drops within 30 days and stays down, CashDiff pays the difference to your Solana wallet in USDC, with no forms or claims to file. For now it pays test USDC on devnet.",
      androidCta: "Seeker & Android",
      tryDemo: "Try the demo store",
      openApp: "Open web dashboard",
      devnet: "Running on Solana devnet, capped at 5 test USDC per purchase for now.",
      receipt: {
        paid: "You paid",
        qualifying: "Confirmed lower price",
        diff: "Difference",
        usdc: (usdc: string) => `≈ ${usdc} to your wallet`,
        caption: (rate: string) =>
          `Example rate: ${rate}. Paid on the first qualifying drop within 30 days (5 test USDC cap).`,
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
      features: [
        {
          title: "Share from store apps",
          short: "Share a product from the Vatan or MediaMarkt app to CashDiff.",
        },
        {
          title: "Wallet sign-in, no email",
          short: "Sign in with your wallet. No email needed.",
        },
        {
          title: "Lira and dollar context",
          short: "See prices and refunds in lira and dollars.",
        },
        {
          title: "Push alert on payout",
          short: "Get a push notification when a payout arrives.",
        },
      ],
      coingeckoCredit: "Data by CoinGecko",
      releasesLink: "GitHub releases",
    },
    teasers: {
      rules: "See the 24-hour rule",
      setup: "Set up Android",
      start: "Try a checkout without spending money, or follow the setup steps for your phone or computer.",
      guide: "Open the setup guide",
      questions: "Have questions?",
      faqLink: "Read the FAQ",
      stores: "Running a store and interested in a pilot?",
      storesLink: "Tell us",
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
          "The devnet demo uses a 20-second interval. Check the pool page for the live setting.",
        poolLink: "See pool rules",
      },
    },
    tryIt: {
      title: "Pick how you want to try CashDiff",
      lead: "New to CashDiff? Start with the demo store. CashDiff pays up to 5 test USDC per purchase on Solana devnet.",
      mobile: {
        name: "Seeker & Android",
        status: "Build from source · No APK yet",
        body: "Share a product from a store app to track its price.",
        steps: [
          "Clone the project from GitHub. Install Node 20+, JDK 17 and the Android SDK. In the mobile/ folder, copy .env.example to .env; the build needs the project’s public Supabase URL and anon key, both listed in .env.example.",
          "Run npm install. Follow the guide to start the emulator and install the test wallet, then run npm run android.",
          "In Settings, tap “Sign in with wallet”. You can sign in with 0 SOL.",
          "Share the product to CashDiff. Enter the price you paid, order number and purchase date, then confirm.",
        ],
        note: "This path is for developers and testers until an APK is published.",
        link: "Open the Android setup guide",
      },
      demo: {
        name: "Demo store",
        status: "Available",
        body: "Protect an order without spending real money.",
        steps: [
          "In the app, tap “Buy from the demo store”. On desktop, see the Chrome extension card, then open the store using the link below.",
          "Pick a product and complete the demo checkout.",
          "On the order page, tap “Protect it in the CashDiff app” and confirm the details on “Protect a purchase”. On desktop, click “Protect”.",
          "During live demos the CashDiff team lowers the price; the admin is password-protected. After a drop, CashDiff checks it twice. Checks are normally 24 hours apart, or 20 seconds apart in the devnet demo. You can follow the protection in the web dashboard.",
        ],
        link: "Open the demo store",
      },
      app: {
        name: "Web dashboard",
        status: "Available",
        body: "See your protected purchases, price charts and payouts.",
        steps: [
          "Open the dashboard and sign in with the one-time code sent to your email.",
          "Connect Phantom or create a wallet with Google or email.",
          "Check the price chart for each purchase. If it paid out, open the transaction in Solana Explorer.",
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
      title: "Numbers",
      dataTitle: "Measured on real stores",
      facts: [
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
        "Live devnet data is temporarily unavailable. Check the pool page for current reserves and rates.",
      offlineRules: [
        ["Watch window", "30 days"],
        ["Normal confirmation gap", "24 hours (shorter on devnet)"],
        ["Payout cap", "5 test USDC"],
      ],
      poolLink: "Pool details",
    },
    judges: {
      title: "Under the hood",
      model: {
        title: "Business model",
        body: "Free for shoppers. The plan: stores pay a commission on sales that come through a CashDiff link; it goes into the pool and covers the payouts. Today commissions are simulated on devnet. The payout cost we measured is about a tenth of a percent of the price: that’s what the commission has to cover.",
        pilot: "Contact us to run a pilot in your store.",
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
          a: "No, it’s free for shoppers. The plan: the store pays a commission on sales that come through CashDiff; that commission goes into the pool and covers the payouts. Today commissions are simulated on devnet.",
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
          a: "You get the difference between what you paid and the first lower price that holds across the confirmation interval, which may be higher than the lowest price over 30 days. CashDiff converts the difference to USDC at payout time and pays once per purchase, up to 5 test USDC on devnet. Later drops don’t trigger a second payout.",
        },
        {
          q: "How do I sign in on mobile and web?",
          a: "On Seeker and Android, you sign in with your wallet using Mobile Wallet Adapter and Sign In With Solana. You can sign in with 0 SOL, without an email address. On the web dashboard, sign in with an email code, then connect Phantom or create a wallet with Google or email.",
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
