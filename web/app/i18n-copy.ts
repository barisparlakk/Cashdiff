// Public site copy in Turkish and English. Turkish is the default (docs/PRODUCT.md:
// "English brand, Turkish UI and slogans"); English is for visitors whose browser asks for it,
// or anyone who picks it with the TR/EN switch (saved in the `lang` cookie).
// Turkish copy never puts a suffix right after a variable; sentences are built around them.

import { APK_URL } from "./home-config.ts";

export type Lang = "tr" | "en";
export const LANG_COOKIE = "lang";

/** A visitor following an /en or /tr link keeps that language even if their cookie differs. */
export function siteHref(pathname: string, href: string) {
  const prefix = pathname.match(/^\/(?:tr|en)(?=\/|$)/)?.[0];
  if (!prefix || !href.startsWith("/") || /^\/(?:\/|(?:tr|en)(?=\/|[?#]|$))/.test(href)) return href;
  return prefix + href.replace(/^\/(?=[?#]|$)/, "");
}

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
      stores: "Mağazalar için",
      app: "Web paneli",
      pool: "Havuz",
    },
    hero: {
      title: "Fiyat düşerse, farkı cebine.",
      lead: "Alışverişinizi ekleyin. Fiyatı 30 gün izleyelim. İlk onaylanan düşüşte farkı otomatik olarak test USDC ile alın.",
      androidCta: "Android’e kurun",
      tryDemo: "Demo mağaza",
      setup: "Kurulum rehberi",
      openApp: "Web panelini açın",
      devnet: "Gerçek para kullanılmaz. Üst sınır 5 test USDC.",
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
      offline: "Devnet havuz verilerine şu anda ulaşılamıyor. Güncel veriler için havuz sayfasında tekrar deneyin.",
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
          short: "Fiyatları ve ödemelerinizi lira ve dolar cinsinden inceleyin.",
        },
        {
          title: "Ödeme bildirimleri",
          short: "Bildirim destekli sürümlerde izin verirseniz ödeme bildirimi alabilirsiniz.",
        },
      ],
      coingeckoCredit: "Kur verisi: CoinGecko",
    },
    teasers: {
      rules: "24 saat kuralını inceleyin",
      setup: "Android kurulum rehberi",
      start: "Demo mağazada ödeme yapmadan sipariş verebilirsiniz. Telefon ve bilgisayar için kurulum adımlarını başlangıç rehberinde bulabilirsiniz.",
      guide: "Başlangıç rehberini açın",
      questions: "Koruma ve ödemeler hakkında bilgi edinin.",
      faqLink: "Sık sorulan sorular",
      stores: "Fiyat düşüşleri mağazanıza iade olarak mı dönüyor?",
      storesLink: "Pilot önerisini inceleyin",
    },
    how: {
      title: "Nasıl çalışır?",
      steps: [
        {
          title: "Alışverişinizi paylaşın",
          body: "Android’de ürünü Vatan veya MediaMarkt uygulamasından CashDiff ile paylaşın. Demo mağazada “CashDiff uygulamasında koru” düğmesine dokunun. Bilgisayarda Chrome eklentisinin “Korumaya al” düğmesi yalnızca demo mağazada çalışır.",
        },
        {
          title: "CashDiff fiyatı 30 gün izler",
          body: "Koruma başladığında mağazada görülen fiyatı esas alırız. Düşüşü doğrulamak için fiyatı normalde en az 24 saat arayla iki kez kontrol ederiz. İki kontrol de 30 günlük süre içinde yapılmalıdır.",
        },
        {
          title: "Fark cüzdanınıza ödenir",
          body: "İki düşük fiyattan yüksek olanını başlangıç fiyatından çıkarırız. İlk onaylanan düşüş için cüzdanınıza en fazla 5 test USDC gönderilir. Android’de ödemeyi İadeler sekmesinde görebilirsiniz.",
        },
      ],
      chart: {
        label: "30 günlük fiyat grafiğinde birkaç saatlik düşüş için ödeme yapılmaz. 24 saat süren ilk düşüş için ödeme yapılır.",
        paid: "Başlangıç fiyatı",
        shortDip: "Kısa düşüş ödenmez",
        held: "24 saat",
        payout: "Ödenir",
        start: "Koruma başlangıcı",
        end: "30. gün",
      },
      why: {
        title: "Neden 24 saat?",
        body: "Vatan ve MediaMarkt’ta bazı ürünlerin fiyatı gece düşüp sabah eski düzeyine dönüyor. CashDiff, bu kısa süreli değişimleri ayırt etmek için fiyatı 24 saat sonra yeniden kontrol eder. İlk onaylanan düşüş, ödeme tutarını belirler.",
        devnetGap: (gap: string) =>
          `Devnet demosunda testleri hızlandırmak için iki fiyat kontrolü arasındaki süre ${gap} olarak ayarlanmıştır. Normal onay süresi 24 saattir.`,
        normalGap: (gap: string) => `Devnet havuzunda iki kontrol arasındaki güncel süre ${gap}.`,
        offlineGap:
          "Devnet’te kontrol aralığı daha kısa olabilir. Güncel süre için havuz sayfasına bakın.",
        poolLink: "Havuz kurallarını inceleyin",
      },
    },
    tryIt: {
      title: "CashDiff’e başlangıç",
      lead: "Telefonunuzda uygulamayı, bilgisayarda Chrome eklentisini kurun. Demo mağazada ücretsiz bir siparişle deneyin. Solana devnet’te her alışveriş için en fazla 5 test USDC ödenir.",
      needsLabel: "Gerekenler",
      result: "Sonuç",
      demo: {
        name: "Demo mağaza",
        needs: "CashDiff uygulaması veya Chrome eklentisi",
        status: "Kullanıma açık",
        body: "Kart bilgisi vermeden bir deneme siparişi oluşturun ve fiyatını takip edin.",
        steps: [
          "Uygulamada “Demo mağazadan al” düğmesine dokunun veya bilgisayarda demo mağazayı açın.",
          "Bir ürün seçin.",
          "Demo siparişinizi tamamlayın.",
          "Sipariş sayfasında “CashDiff uygulamasında koru” düğmesine dokunun veya bilgisayarda “Korumaya al” düğmesine tıklayın.",
          "Mobil cihazda “Alışverişi koru” ekranındaki bilgileri onaylayın.",
          "Otomatik demo açıksa koruma başladıktan yaklaşık bir dakika sonra fiyat düşebilir. İki kontrol arasındaki süre normalde en az 24 saat, devnet demosunda ise 20 saniye kadar kısa olabilir.",
        ],
        result: "Fiyat değişmediyse korumanın etkin olduğunu kontrol edin. Android’de siparişiniz Alışverişler, ödemeniz İadeler sekmesindedir. Web hesabınız ayrıdır. Eklentiyi kullandıysanız panele aynı e-posta adresiyle girin.",
        link: "Demo mağazayı açın",
      },
      app: {
        name: "Web paneli",
        needs: "E-posta adresiniz",
        status: "Kullanıma açık",
        body: "Alışverişlerinizi ve ödemelerinizi tarayıcıdan takip edin.",
        steps: [
          "Web panelini açın.",
          "E-posta adresinize gelen tek kullanımlık kodla giriş yapın.",
          "Phantom cüzdanınızı bağlayın veya Google hesabınızla ya da e-posta adresinizle bir cüzdan oluşturun.",
          "Koruma altındaki alışverişinizin fiyat grafiğini inceleyin.",
        ],
        result: "Grafikte fiyat değişimlerini görebilir, tamamlanan ödemeleri Solana Explorer’da inceleyebilirsiniz.",
        link: "Web panelini açın",
      },
      extension: {
        name: "Chrome eklentisi",
        needs: "Bilgisayarda Chrome, e-posta adresiniz ve Solana cüzdan adresiniz",
        status: "Yalnızca masaüstü",
        body: "Eklenti henüz Chrome Web Mağazası’nda yer almıyor. Kurulum için geliştirici modunu kullanın.",
        steps: [
          "CashDiff deposunu GitHub’dan ZIP dosyası olarak indirin.",
          "Arşivi çıkarın.",
          "Chrome’da chrome://extensions sayfasını açın.",
          "Geliştirici modunu etkinleştirin.",
          "“Paketlenmemiş öğe yükle” düğmesiyle extension/ klasörünü seçin.",
          "Eklentiler menüsünden CashDiff’i açın.",
          "E-posta adresinize gelen kodla giriş yapın.",
          "Solana cüzdan adresinizi kaydedin.",
          "Demo mağazada bir sipariş verin.",
          "Sipariş onay sayfasında “Korumaya al” düğmesine tıklayın.",
        ],
        result: "Koruduğunuz siparişi görmek için web paneline eklentide kullandığınız e-posta adresiyle giriş yapın.",
        link: "Eklenti kurulum rehberini açın",
      },
      mobile: {
        name: "Seeker ve Android",
        needs: "Android telefon ve bir Solana cüzdan uygulaması (Seeker Wallet, Phantom veya Solflare)",
        status: "Kullanıma açık · APK",
        body: "Uygulama henüz Google Play’de değil. Android kurulum dosyasını CashDiff’in GitHub sayfasında bulabilirsiniz.",
        steps: [
          "Telefonunuzda CashDiff’in GitHub sürüm sayfasını açın. “Assets” bölümündeki .apk dosyasını indirin (yaklaşık 150 MB).",
          "İndirdiğiniz dosyayı açın. Android tarayıcıya yükleme izni vermenizi isterse kurulumdan sonra bu izni kapatın.",
          "Phantom kullanıyorsanız Phantom’da “Ayarlar > Geliştirici Ayarları” altından Testnet modunu açın.",
          "CashDiff’i açın, Alışverişler sekmesinde “Demo mağazadan al” düğmesine dokunun ve demo siparişinizi verin. Gerçek ödeme alınmaz.",
          "Sipariş sayfasında “CashDiff uygulamasında koru” düğmesine dokunun, bilgileri kontrol edip “Koru” düğmesine dokunun.",
          "Uygulama isterse “Cüzdanla giriş yap” düğmesine dokunun. Cüzdanınızda SOL olması gerekmez.",
          "Alışverişler sekmesinde “Korunuyor” yazısını kontrol edin. Fiyat düşüşü iki kez doğrulanırsa test ödemesi İadeler sekmesinde görünür.",
        ],
        result: "Vatan ve MediaMarkt uygulamalarından da ürün paylaşabilirsiniz. Girdiğiniz fiyat ile mağaza fiyatı arasındaki fark yaklaşık %2’yi aşmamalıdır.",
        link: "GitHub’dan APK’yı alın",
        sourceLink: "Kaynak koddan kurulum rehberi",
      },
    },
    numbers: {
      title: "Fiyat ve ödeme verileri",
      dataTitle: "Fiyat koruması simülasyonu",
      facts: [
        ["3 günde koşulları sağlayan örnek alışverişler", "%6,2"],
        ["30 günde koşulları sağlayan örnek alışverişler", "%42,6"],
        ["30 günlük maliyet (5 USDC üst sınırıyla)", "fiyatın %0,52’si"],
        ["Onaylanan toplam düşüş tutarının karşılanan payı (5 USDC üst sınırıyla)", "%8,6"],
      ],
      dataNote:
        "Vatan ve MediaMarkt’ta 14 Kasım–22 Aralık 2026 arasında izlediğimiz 86 üründen 80’i için 30 günlük veri vardı. 1.842 örnek alışverişte ürün bazında ortalama uygunluk %42,6 idi (%95 güven aralığı %34,0–53,5). Ödeme almayanlar da hesaba katıldığında üst sınır olmadan ortalama maliyet fiyatın %3,27’sine çıkardı. Örneklem ağırlıklı olarak elektronikten oluşuyor ve Black Friday’i kapsıyor. Gerçek sipariş verisi kullanmadık.",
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
      readAt: "Son okuma",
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
        body: "CashDiff alışveriş yapanlar için ücretsizdir. Mağazaların CashDiff bağlantısı üzerinden yapılan satışlardan ödeyeceği komisyonlarla bir havuz oluşturmayı değerlendiriyoruz. Şimdilik komisyonları ve ödemeleri yalnızca test ortamında simüle ediyoruz. 30 günlük simülasyonda alışveriş başına ortalama ödeme maliyeti 5 test USDC üst sınırıyla fiyatın %0,52’si, üst sınır olmadan %3,27’siydi.",
        pilot: "Mağazalar için pilot önerisini inceleyin",
      },
      solana: {
        title: "Solana ve Seeker altyapısı",
        body: "Mobil uygulamada Mobile Wallet Adapter ve Sign In With Solana ile cüzdanınız üzerinden giriş yapabilirsiniz. CoinGecko verileriyle fiyatları lira ve dolar cinsinden karşılaştırabilirsiniz. CashDiff’in fiyat takip sistemi imzalı fiyat kayıtlarını Solana’ya gönderir. İlk düşüş onaylandığında devnet’te çalışan Anchor programı havuzdan cüzdanınıza en fazla 5 test USDC aktarır. İki kontrol arasında normalde en az 24 saat geçer. Devnet’te bu süre daha kısa olabilir.",
        program: "Program",
        explorer: "Solana Explorer’da görüntüleyin",
      },
    },
    faq: {
      title: "Sık sorulan sorular",
      items: [
        {
          q: "CashDiff’i Seeker veya başka bir Android cihazda nasıl deneyebilirim?",
          a: "Kurulum dosyasını (APK) GitHub Releases sayfasından indirip telefonunuza kurabilirsiniz. Adımlar başlangıç rehberindedir. Uygulama henüz Google Play’de değil. Kaynak koddan kurmak isterseniz GitHub’daki mobil kurulum rehberini izleyebilirsiniz.",
          link: { href: APK_URL, label: "GitHub’dan APK’yı alın" },
        },
        {
          q: "Android uygulamasında demo mağazayı nasıl denerim?",
          a: "Alışverişler sekmesinde “Demo mağazadan al” düğmesine dokunun ve demo siparişinizi verin. Gerçek ödeme alınmaz. Sipariş sayfasında “CashDiff uygulamasında koru” düğmesine dokunduğunuzda “Alışverişi koru” ekranı açılır. Ürün, fiyat ve sipariş numarası otomatik olarak doldurulur. Chrome eklentisi yalnızca masaüstünde kullanılabilir.",
        },
        {
          q: "CashDiff ücretli mi?",
          a: "Alışveriş yapanlar için ücretsizdir. Mağaza komisyonlarıyla finanse edilen bir ödeme havuzunu değerlendiriyoruz. Bugün yalnızca test ortamında komisyonları simüle ediyoruz.",
        },
        {
          q: "CashDiff gerçek para ile ödeme yapıyor mu?",
          a: "Hayır. CashDiff şu anda Solana devnet’te alışveriş başına en fazla 5 test USDC öder. Tüm adımları demo mağazada deneyebilirsiniz. Gerçek parayla ödeme başladığında bekleme listesine kaydolanlara haber vereceğiz.",
        },
        {
          q: "Hangi mağazalar destekleniyor?",
          a: "Android uygulamasında Vatan Bilgisayar, MediaMarkt ve demo mağaza alışverişlerinizi koruyabilirsiniz. Bilgisayarda Chrome eklentisi yalnızca demo mağazada koruma sağlar. Vatan, MediaMarkt ve Hepsiburada’da eklenti yalnızca ölçüm için veri kaydeder.",
        },
        {
          q: "Fiyat düştüğünde ödeme ne zaman yapılır?",
          a: "Son 7 gün içinde yaptığınız alışverişleri ekleyebilirsiniz. İki düşük fiyatın da 30 günlük koruma süresi içinde görülmesi gerekir. Kontroller arasında normalde en az 24 saat geçer. Devnet’te güncel süreyi Havuz sayfasında görebilirsiniz. Ödeme için Android’de İadeler sekmesine bakın. Bildirimler yalnızca desteklenen sürümlerde, izin verirseniz çalışır.",
        },
        {
          q: "Ödeme tutarı nasıl hesaplanır?",
          a: "Başlangıç fiyatı, koruma açılırken mağazanın ürün sayfasında gördüğümüz fiyattır. İki düşük fiyattan yüksek olanını bu tutardan çıkarırız. Farkı ödeme anındaki havuz kuruyla test USDC’ye çeviririz. Yalnızca ilk onaylanan düşüş için en fazla 5 test USDC ödenir.",
        },
        {
          q: "Mobil uygulamaya ve web paneline nasıl giriş yapabilirim?",
          a: "Seeker ve diğer Android cihazlarda Mobile Wallet Adapter ve Sign In With Solana ile cüzdanınızı kullanarak giriş yapabilirsiniz. E-posta adresi veya SOL bakiyesi gerekmez. Web paneline e-posta adresinize gelen kodla giriş yaptıktan sonra Phantom cüzdanınızı bağlayabilir veya Google hesabınızla ya da e-posta adresinizle yeni bir cüzdan oluşturabilirsiniz. Android uygulamasıyla web paneli ayrı giriş yöntemleri kullanır: Android uygulamasında korunan alışverişler uygulamadaki “Alışverişler” ve “İadeler” sekmelerinde görünür; web paneli ve Chrome eklentisi e-posta koduyla çalışır. Android’de Phantom kullanıyorsanız CashDiff Solana devnet ve test USDC ile çalıştığı için Phantom’da “Ayarlar > Geliştirici Ayarları” altından Testnet modunu açın.",
        },
        {
          q: "CoinGecko verileri nasıl kullanılır?",
          a: "Android uygulamasında ürün fiyatlarını lira ve dolar cinsinden karşılaştırarak kur değişimlerinin etkisini görebilirsiniz. İadeler ekranında test USDC olarak aldığınız ödemenin hem ödeme günündeki hem de bugünkü lira karşılığını inceleyebilirsiniz.",
        },
        {
          q: "Alışveriş fiyatı nasıl doğrulanır?",
          a: "Girdiğiniz fiyat ile mağazanın ürün sayfasındaki güncel fiyat arasındaki fark yaklaşık %2’yi aşarsa koruma başlamaz. Bu kontrol ürünün fiyatını doğrular. CashDiff, Vatan ve MediaMarkt siparişlerinizi mağazanın kayıtlarından doğrulamaz.",
        },
        {
          q: "Hangi bilgilerimi saklıyorsunuz?",
          a: "Web paneline girişte e-posta adresinizi, mobil uygulamaya girişte yalnızca cüzdan adresinizi saklarız. Koruma kaydında ürün, fiyat, tarih ve cüzdan adresi yer alır. Aynı siparişin iki kez korunmasını önlemek için sipariş numaranızın yalnızca dijital özetini saklarız. Demo mağaza kendi siparişlerini numarasıyla kaydeder. Android’de bildirimleri etkinleştirirseniz bildirim anahtarınızı da saklarız.",
        },
        {
          q: "Ürünü iade edersem fiyat farkı ne olur?",
          a: "İade ve iptal işlemlerini mağazayla yürütün. İade ettiğiniz bir ürünü korumaya almayın. Demo mağazada sipariş kontrolü açıksa iade kaydı bekleyen ödemeyi durdurabilir. Test ödemesi iade süresinin bitmesini beklemez. Daha önce ödenen test USDC geri alınmaz ve parasal değeri yoktur.",
        },
      ],
    },
    feedback: {
      title: "İletişim ve geri bildirim",
      body: "Sorularınızı, önerilerinizi, hata bildirimlerinizi veya pilot uygulama taleplerinizi iletebilirsiniz. Her mesajı inceliyoruz.",
      kindLabel: "Konu",
      kinds: { idea: "Fikir", bug: "Hata", question: "Soru", pilot: "Mağaza pilotu" },
      pilotHint: "Yanıt için iş e-postanızı aşağıya ekleyebilirsiniz. Müşteri bilgisi veya sipariş numarası paylaşmayın.",
      messageLabel: "Mesajınız",
      placeholders: {
        idea: "Hangi özelliğin eklenmesini istersiniz?",
        bug: "Sorunu ve hangi adımda ortaya çıktığını açıklayın.",
        question: "Sorunuzu yazın.",
        pilot: "Mağazanızı, görevinizi ve hangi ürün grubunda fiyat düşüşlerini incelemek istediğinizi yazın.",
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
      body: "Gerçek parayla ödemeler başladığında size e-posta ile haber verelim.",
    },
    footer: {
      made: "Solana devnet’te fiyat düşüşü koruması. CashDiff, Kasım 2026’da Dev3pack’te “Best App Overall on Solana” ödülünü kazandı.",
      coingecko: "Kur verisi: CoinGecko",
      app: "Web paneli",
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
      consent: "E-posta adresinizi yalnızca gerçek parayla ödemeler başladığında size haber vermek için kullanırız. Adresinizin silinmesini dilediğiniz zaman talep edebilirsiniz.",
      done: "Bekleme listesine kaydoldunuz. Gerçek parayla ödemeler başladığında size e-posta göndereceğiz.",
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
      stores: "For stores",
      app: "Web dashboard",
      pool: "Pool",
    },
    hero: {
      title: "Price dropped? Get the diff.",
      lead: "Add a purchase. We’ll track its price for 30 days and automatically pay the first confirmed drop in test USDC.",
      androidCta: "Get the app",
      tryDemo: "Demo store",
      setup: "Setup guide",
      openApp: "Open the web dashboard",
      devnet: "No real money. Up to 5 test USDC per purchase.",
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
      offline: "Devnet pool data is temporarily unavailable. Retry loading live data on the pool page.",
      poolLink: "View pool",
    },
    seeker: {
      title: "Seeker & Android",
      features: [
        {
          title: "Share from store apps",
          short: "Share a product with CashDiff from the Vatan or MediaMarkt app.",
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
          short: "In builds that support notifications, you can opt in to payout alerts.",
        },
      ],
      coingeckoCredit: "Data provided by CoinGecko",
    },
    teasers: {
      rules: "Review the 24-hour rule",
      setup: "Android setup guide",
      start: "Place a demo order without making a payment. The setup guide covers both mobile and desktop.",
      guide: "Open the setup guide",
      questions: "Learn about protection and payouts.",
      faqLink: "Read the FAQ",
      stores: "Do price drops lead to returns at your store?",
      storesLink: "Explore the proposed pilot",
    },
    how: {
      title: "How it works",
      steps: [
        {
          title: "Share your purchase",
          body: "On Android, share a product from Vatan or MediaMarkt with CashDiff. In the demo store, tap “Protect it in the CashDiff app”. On desktop, the Chrome extension’s “Protect” button works in the demo store only.",
        },
        {
          title: "CashDiff tracks the price for 30 days",
          body: "The store’s listed price when protection starts sets the baseline. We check a lower price twice, normally at least 24 hours apart. Both checks must fall within the 30 days.",
        },
        {
          title: "Receive the difference in your wallet",
          body: "We subtract the higher of the two lower prices from the starting price. The first confirmed drop pays up to 5 test USDC to your wallet. On Android, check the Refunds tab.",
        },
      ],
      chart: {
        label: "Over 30 days, a brief price drop earns no payout. The first drop that lasts 24 hours qualifies.",
        paid: "Starting price",
        shortDip: "Brief drop, no payout",
        held: "24 hours",
        payout: "Paid",
        start: "Protection starts",
        end: "Day 30",
      },
      why: {
        title: "Why 24 hours?",
        body: "At Vatan and MediaMarkt, some prices fall overnight and return to their previous level by morning. CashDiff checks the price again after 24 hours to exclude these temporary changes. The first confirmed drop determines the payout.",
        devnetGap: (gap: string) =>
          `The devnet demo uses a shorter interval of ${gap} for testing. The standard interval is 24 hours.`,
        normalGap: (gap: string) => `Current devnet pool confirmation interval: ${gap}.`,
        offlineGap:
          "The interval can be shorter on devnet. Check the pool page for the current setting.",
        poolLink: "See pool rules",
      },
    },
    tryIt: {
      title: "Get started with CashDiff",
      lead: "Install the Android app or the desktop Chrome extension, then try a free demo order. Payouts on Solana devnet are capped at 5 test USDC per purchase.",
      needsLabel: "What you need",
      result: "What you’ll see",
      demo: {
        name: "Demo store",
        needs: "CashDiff app or Chrome extension",
        status: "Available",
        body: "Place a free test order and follow its price. You won’t need a payment card.",
        steps: [
          "In the app, tap “Buy from the demo store”. On desktop, open the demo store in Chrome.",
          "Select a product.",
          "Complete the demo checkout.",
          "On the order page, tap “Protect it in the CashDiff app” or click “Protect” on desktop.",
          "On mobile, confirm the details on the “Protect a purchase” screen.",
          "If automatic demo pricing is enabled, the price may drop about a minute after protection starts. The two checks are normally at least 24 hours apart. On devnet the minimum can be as short as 20 seconds.",
        ],
        result: "If the price hasn’t changed, check that protection is active. On Android, look in Purchases for the order and Refunds for the payout. Web accounts are separate. If you used the extension, sign in to the dashboard with the same email address.",
        link: "Open the demo store",
      },
      app: {
        name: "Web dashboard",
        needs: "Email address",
        status: "Available",
        body: "Track purchases and payouts in your browser.",
        steps: [
          "Open the web dashboard.",
          "Sign in with the one-time code sent to your email.",
          "Connect Phantom or create a wallet with Google or email.",
          "Review the price chart for a protected purchase.",
        ],
        result: "The chart shows price changes. You can view completed payouts in Solana Explorer.",
        link: "Open the web dashboard",
      },
      extension: {
        name: "Chrome extension",
        needs: "Desktop Chrome, email and a Solana wallet address",
        status: "Desktop only",
        body: "The extension is not yet in the Chrome Web Store. Use Developer mode to install it.",
        steps: [
          "Download the CashDiff repository from GitHub as a ZIP file.",
          "Unzip the archive.",
          "Open chrome://extensions in Chrome.",
          "Turn on Developer mode.",
          "Use “Load unpacked” to select the extension/ folder.",
          "Open CashDiff from the Extensions menu.",
          "Sign in with the code sent to your email.",
          "Save your Solana wallet address.",
          "Place an order in the demo store.",
          "Click “Protect” on the order confirmation page.",
        ],
        result: "To see your protected order, sign in to the web dashboard with the email address you used in the extension.",
        link: "Open the extension setup guide",
      },
      mobile: {
        name: "Seeker & Android",
        needs: "An Android phone and a Solana wallet app (Seeker Wallet, Phantom or Solflare)",
        status: "Available · APK",
        body: "The app isn’t on Google Play yet. The Android installer is on CashDiff’s GitHub releases page.",
        steps: [
          "On your phone, open the CashDiff release on GitHub. Under “Assets”, download the .apk file (about 150 MB).",
          "Open the downloaded file. If Android asks for permission to install apps from your browser, turn it off again after installation.",
          "If you use Phantom, turn on Testnet mode under “Settings > Developer Settings” in Phantom.",
          "Open CashDiff, tap “Buy from the demo store” in the Purchases tab and place a demo order. No real payment is taken.",
          "On the order page, tap “Protect it in the CashDiff app”, check the details and tap “Protect”.",
          "If the app asks, tap “Sign in with wallet”. Your wallet doesn’t need any SOL.",
          "Look for “Protected” in Purchases. If two price checks confirm the drop, the test payout appears in Refunds.",
        ],
        result: "You can also share products from the Vatan and MediaMarkt apps. The price you enter must be within about 2% of the store price.",
        link: "Get the APK on GitHub",
        sourceLink: "Build from source",
      },
    },
    numbers: {
      title: "Price and payout data",
      dataTitle: "Price protection simulation",
      facts: [
        ["Simulated purchases qualifying in 3 days", "6.2%"],
        ["Simulated purchases qualifying in 30 days", "42.6%"],
        ["30-day payout cost (5 USDC cap)", "0.52% of price"],
        ["Share of the total qualifying drop amount covered (5 USDC cap)", "8.6%"],
      ],
      dataNote:
        "Of 86 products tracked at Vatan and MediaMarkt from 14 November to 22 December 2026, 80 had 30 days of data. Across 1,842 simulated purchases, the average qualifying share per product was 42.6% (95% confidence interval 34.0–53.5%). Including purchases with no payout, the average cost without a cap would have been 3.27% of the price. The sample was mostly electronics and included Black Friday. We used no real orders.",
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
      readAt: "Last checked",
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
        body: "CashDiff is free for shoppers. We’re exploring a pool funded by store commissions on purchases through CashDiff links. Today we only simulate commissions and payouts in a test environment. In our 30-day simulation, the average payout cost per purchase was 0.52% of the price with a 5 test USDC cap and 3.27% without a cap.",
        pilot: "Explore the proposed pilot for stores",
      },
      solana: {
        title: "Solana and Seeker",
        body: "The mobile app uses Mobile Wallet Adapter and Sign In With Solana for wallet sign-in. CoinGecko data lets shoppers compare prices in lira and dollars. CashDiff records signed price observations on Solana. Once the first price drop is confirmed, the Anchor program transfers up to 5 test USDC from the pool to the shopper’s wallet. The checks are normally at least 24 hours apart. The devnet interval can be shorter.",
        program: "Program",
        explorer: "View in Solana Explorer",
      },
    },
    faq: {
      title: "Frequently asked questions",
      items: [
        {
          q: "How can I try CashDiff on Seeker or another Android device?",
          a: "Download the install file (APK) from our GitHub Releases page and install it on your phone. The setup guide lists the steps. The app isn’t on Google Play yet. To build it from source, follow the mobile README on GitHub.",
          link: { href: APK_URL, label: "Get the APK on GitHub" },
        },
        {
          q: "How do I try the demo store in the Android app?",
          a: "In the Purchases tab, tap “Buy from the demo store” and place a demo order. No payment is required. On the order page, tap “Protect it in the CashDiff app”. The “Protect a purchase” screen opens with the product, price and order number filled in. The Chrome extension is available only on desktop.",
        },
        {
          q: "Is there a fee for using CashDiff?",
          a: "CashDiff is free for shoppers. We’re exploring a payout pool funded by store commissions. Today, commissions are simulated in a test environment.",
        },
        {
          q: "Does CashDiff pay real money?",
          a: "No. CashDiff currently pays up to 5 test USDC per purchase on Solana devnet. You can try the full process in the demo store. We will notify people on the waitlist when real-money payouts become available.",
        },
        {
          q: "Which stores does CashDiff support?",
          a: "The Android app protects purchases from Vatan Bilgisayar, MediaMarkt and the demo store. On desktop, the Chrome extension protects only demo store orders. At Vatan, MediaMarkt and Hepsiburada, the extension only records data for measurement.",
        },
        {
          q: "When will I receive a payout after a price drop?",
          a: "Add your purchase within 7 days of buying it. Both lower prices must be observed within the 30 days after activation, normally at least 24 hours apart. See the Pool page for the current devnet interval. On Android, check Refunds for the payout. Notifications require a supported build and your permission.",
        },
        {
          q: "How is the payout calculated?",
          a: "We start with the price on the store’s product page when protection opens. We subtract the higher of the two lower prices, then convert the difference to test USDC at the pool’s rate at payment. Only the first confirmed drop pays, up to 5 test USDC per purchase.",
        },
        {
          q: "How do I sign in to the mobile app or web dashboard?",
          a: "On Seeker and other Android devices, sign in with your wallet using Mobile Wallet Adapter and Sign In With Solana. No email address or SOL balance is required. On the web dashboard, sign in with an email code, then connect Phantom or create a wallet with Google or email. The Android app and the web dashboard use separate sign-in methods: purchases protected in the Android app appear in the app’s Purchases and Refunds tabs, while the web dashboard and Chrome extension use an email code. If you use Phantom on Android, turn on Testnet mode in Phantom under Settings > Developer Settings, because CashDiff runs on Solana devnet with test USDC.",
        },
        {
          q: "How does CashDiff use CoinGecko data?",
          a: "The Android app uses CoinGecko exchange rates to show prices in Turkish lira and US dollars. This helps you assess the effect of currency movements. You can also compare the lira value of each test USDC payout on the payment date and today.",
        },
        {
          q: "How does CashDiff verify the purchase price?",
          a: "We compare the price you entered with the current price on the product page. If they differ by more than about 2%, protection won’t start. This checks the listed price. CashDiff does not verify your order against Vatan’s or MediaMarkt’s sales records.",
        },
        {
          q: "What information does CashDiff store?",
          a: "For sign-in, we store your email address on the web or only your wallet address on mobile. Each protection record includes the product, price, date and wallet address. We store only a hash of the order number to prevent duplicate protection. The demo store keeps its own orders with their numbers. If you enable Android notifications, we also store your push notification token.",
        },
        {
          q: "What if I return the item after a price drop?",
          a: "Handle returns and cancellations with the store. Don’t protect returned items. If demo order checks are on, a recorded return can stop a pending payout. Test payouts don’t wait for the return window to close. A return won’t reverse test USDC already paid. It has no monetary value.",
        },
      ],
    },
    feedback: {
      title: "Contact and feedback",
      body: "Send a question, suggestion, bug report or request for a store pilot. We review every message.",
      kindLabel: "Topic",
      kinds: { idea: "Idea", bug: "Bug", question: "Question", pilot: "Store pilot" },
      pilotHint: "Add your work email below for a reply. Please leave out customer details and order numbers.",
      messageLabel: "Your message",
      placeholders: {
        idea: "Describe the feature you would like to see.",
        bug: "Describe the issue and when it occurred.",
        question: "Enter your question.",
        pilot: "Tell us about your store, your role and the product category you’d like to study.",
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
      body: "Join the waitlist to receive an email when real-money payouts become available.",
    },
    footer: {
      made: "Price-drop protection on Solana devnet. Best App Overall on Solana at Dev3pack, November 2026.",
      coingecko: "Data provided by CoinGecko",
      app: "Web dashboard",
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
      consent: "We use your email address only to notify you when real-money payouts become available. You may request its deletion at any time.",
      done: "You have joined the waitlist. We will email you when real-money payouts become available.",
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
