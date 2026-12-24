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
      stores: "Mağazalar için",
      faq: "SSS",
      about: "Hakkımızda",
      app: "Web paneli",
      pool: "Havuz",
    },
    hero: {
      title: "Fiyat düşerse, farkı cebine.",
      lead: "Aldığınız ürünün fiyatını 30 gün boyunca izleriz. Fiyat düşer ve düşük kalırsa aradaki farkı size göndeririz. Başvuru yapmanız gerekmez.",
      androidCta: "Android’e indirin",
      tryDemo: "Demo mağazayı deneyin",
      openApp: "Web panelini açın",
      devnet: "Test aşamasındayız. Ödemeler gerçek para değil, test USDC ile yapılır. Üst sınır alışveriş başına 5 test USDC’dir.",
      receipt: {
        paid: "Ödediğiniz tutar",
        qualifying: "Onaylanan fiyat",
        diff: "Fark",
        usdc: (usdc: string) => `Tahmini ödeme ≈ ${usdc}`,
        caption: (_rate: string) => "Örnek ödeme, 30 gün içinde onaylanan ilk fiyat düşüşüne göre hesaplanır. Üst sınır 5 test USDC’dir.",
      },
    },
    homeHow: {
      title: "Nasıl çalışır?",
      steps: [
        {
          title: "Alışverişinizi ekleyin",
          body: "Vatan veya MediaMarkt uygulamasından ürünü CashDiff ile paylaşın. Denemek için demo mağazadan da sipariş verebilirsiniz.",
          pictureLabel: "CashDiff uygulamasında koruma altındaki Kablosuz Kulaklık alışverişi kartı",
        },
        {
          title: "Fiyatı biz izleriz",
          body: "30 gün boyunca kontrol ederiz. Birkaç saatlik düşüşler sayılmaz, fiyatın normalde 24 saat düşük kalması gerekir.",
          pictureLabel: "CashDiff uygulamasında ürün fiyatının ödediğiniz tutarın altına düşüp düşük kaldığını gösteren grafik",
        },
        {
          title: "Farkı size göndeririz",
          body: "Düşüş onaylanınca aradaki fark cüzdanınıza test USDC olarak gelir.",
          pictureLabel: "CashDiff uygulamasında onaylanan fiyat farkının test USDC olarak ödendiğini gösteren iade kartı",
        },
      ],
      note: "Görsellerdeki ürün ve tutarlar örnektir.",
      picture: {
        product: "Kablosuz Kulaklık",
        store: "Demo Mağaza",
        paid: (amount: string) => `Ödedin ${amount}`,
        protected: "Korunuyor",
        daysLeft: "30 gün kaldı",
        paidLine: (amount: string) => `Ödediğin fiyat ${amount}`,
        todayLine: (amount: string) => `Bugünkü fiyat ${amount}`,
        refundPaid: "İade ödendi",
        approxUsdc: (amount: string) => `≈ ${amount} test USDC`,
      },
    },
    today: {
      title: "Bugün neler çalışıyor?",
      liveTitle: "Kullanıma açık, test parasıyla",
      live: [
        "Demo mağaza: siparişten ödemeye kadar tüm adımlar",
        "Android uygulaması: Vatan, MediaMarkt ve demo mağaza alışverişleri",
        "Web paneli: fiyat grafikleri ve ödemeler",
        "Chrome eklentisi: bilgisayarda, demo mağaza için",
      ],
      nextTitle: "Sırada",
      next: [
        "Gerçek parayla ilk ödemeler",
        "İlk pilot mağazalar",
      ],
    },
    homeStores: {
      title: "Mağazanız mı var?",
      body: "Sattığınız ürünün fiyatı düştüğünde farkı müşterinize ödemek isterseniz birlikte deneyelim. İlk pilot mağazaları arıyoruz.",
      button: "Bizimle iletişime geçin",
    },
    liveStrip: {
      heading: "Test havuzundan canlı sayılar",
      readAt: (date: string) => `Son okuma: ${date}`,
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
          short: "Bildirimlere izin verirseniz fark ödendiğinde telefonunuza haber gelir.",
        },
      ],
      coingeckoCredit: "Kur verisi: CoinGecko",
    },
    teasers: {
      rules: "24 saat kuralını inceleyin",
      setup: "Android kurulum rehberi",
      guide: "Başlangıç rehberini açın",
      faqLink: "Sık sorulan sorular",
      moreLabel: "Diğer sayfalar",
    },
    how: {
      title: "Nasıl çalışır?",
      steps: [
        {
          title: "Alışverişinizi paylaşın",
          body: "Seeker veya başka bir Android cihazda ürünü Vatan veya MediaMarkt uygulamasından CashDiff ile paylaşın. Demo mağazada sipariş sayfasındaki “CashDiff uygulamasında koru” düğmesine dokunun. Bilgisayarda yalnızca demo mağazada Chrome eklentisinin “Korumaya al” düğmesine tıklayın. CashDiff mağazadaki fiyatı doğrular ve korumayı Solana’ya kaydeder.",
        },
        {
          title: "CashDiff fiyatı 30 gün izler",
          body: "Fiyat düştüğünde CashDiff, normalde 24 saat sonra fiyatı yeniden kontrol eder. Fiyat hâlâ düşükse düşüş onaylanır. Ödeme tutarını ilk onaylanan düşüş belirler.",
        },
        {
          title: "Fark cüzdanınıza ödenir",
          body: "CashDiff farkı ödeme anındaki kurla test USDC’ye çevirir ve Solana cüzdanınıza gönderir. Devnet’te her alışveriş için en fazla 5 test USDC ödenir. Ödemelerinizi İadeler sekmesinde görebilirsiniz. Bildirimlere izin verdiyseniz telefonunuza da haber gelir.",
        },
      ],
      chart: {
        label: "30 günlük fiyat grafiğinde birkaç saatlik düşüş için ödeme yapılmaz. 24 saat süren ilk düşüş için ödeme yapılır.",
        paid: "Ödediğiniz fiyat",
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
          "Devnet demosunda iki kontrol arasında 20 saniye beklenir. Güncel süreyi havuz sayfasında görebilirsiniz.",
        poolLink: "Havuz kurallarını inceleyin",
      },
    },
    tryIt: {
      title: "CashDiff’e başlangıç",
      lead: "İlk denemeniz için demo mağazayı kullanın. Fiyat koruma başladıktan sonraki 30 gün içinde düşer ve düşük kalırsa CashDiff, Solana devnet’te alışveriş başına en fazla 5 test USDC öder.",
      needsLabel: "Gerekenler",
      result: "Sonuç",
      demo: {
        name: "Demo mağaza",
        needs: "CashDiff uygulaması veya Chrome eklentisi",
        status: "Kullanıma açık",
        body: "Gerçek ödeme yapmadan bir siparişi korumaya alın. Yaklaşık bir dakika sonra demo mağaza o ürünün fiyatını kendisi düşürür, siz de ödemenin geldiğini görürsünüz.",
        steps: [
          "Uygulamada “Demo mağazadan al” düğmesine dokunun veya bilgisayarda aşağıdaki bağlantıdan mağazayı açın.",
          "Bir ürün seçin.",
          "Demo siparişinizi tamamlayın.",
          "Sipariş sayfasında “CashDiff uygulamasında koru” düğmesine dokunun veya bilgisayarda “Korumaya al” düğmesine tıklayın.",
          "Mobil cihazda “Alışverişi koru” ekranındaki bilgileri onaylayın.",
          "Demo mağaza yaklaşık bir dakika sonra fiyatı düşürür. İki kontrol arasında normalde 24 saat, devnet demosunda 20 saniye geçer. Ardından fark ödenir.",
        ],
        result: "Android’deki cüzdan hesabınız ile web’deki e-posta hesabınız ayrıdır. Uygulamada koruduğunuz siparişi Alışverişler sekmesinde görebilirsiniz. Eklentiyi kullandıysanız web paneline aynı e-posta adresiyle giriş yapın.",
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
        body: "Uygulama henüz Google Play’de değil. Kurulum dosyasını (APK) GitHub’dan indirip Android telefonunuza kurabilirsiniz.",
        steps: [
          "Telefonunuzda aşağıdaki indirme bağlantısını açın ve .apk dosyasını indirin (yaklaşık 150 MB).",
          "İndirilen dosyayı açın. Android sorarsa tarayıcınızın uygulama yüklemesine izin verin.",
          "Phantom kullanıyorsanız Phantom’da “Ayarlar > Geliştirici Ayarları” altından Testnet modunu açın.",
          "CashDiff’i açın, Alışverişler sekmesinde “Demo mağazadan al” düğmesine dokunun ve demo siparişinizi verin. Gerçek ödeme alınmaz.",
          "Sipariş sayfasında “CashDiff uygulamasında koru” düğmesine dokunun, bilgileri kontrol edip “Koru” düğmesine dokunun.",
          "Uygulama isterse “Cüzdanla giriş yap” düğmesine dokunun. Cüzdanınızda SOL olması gerekmez.",
          "“Korunuyor” yazısını gördükten yaklaşık bir dakika sonra demo mağaza fiyatı kendisi düşürür. İki kontrolün ardından fark İadeler sekmesinde görünür.",
        ],
        result: "Vatan ve MediaMarkt uygulamalarından da ürün paylaşabilirsiniz. Girdiğiniz fiyat ile mağaza fiyatı arasındaki fark yaklaşık %2’yi aşmamalıdır.",
        link: "APK’yı indirin",
        sourceLink: "Kaynak koddan kurulum rehberi",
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
    stores: {
      title: "Mağazalar için fiyat koruması",
      lead: "Müşteriniz aldığı ürünü birkaç gün sonra daha ucuza görünce ya iade edip yeniden alır ya da size yazar. CashDiff hangi siparişlerde fiyatın düştüğünü bulur ve farkı hesaplar. Ödemeyi siz, kendi yönteminizle yaparsınız.",
      status: "Mağaza sürümü pilot aşamasında. İlk mağazaları arıyoruz.",
      writeButton: "Bize yazın",
      emailSubject: "Mağaza pilotu",
      demoButton: "Demo mağazayı görün",
      pilotTitle: "Pilot nasıl işler?",
      pilotSteps: [
        {
          title: "Sipariş bilgisini paylaşırsınız",
          body: "Ürün, ödenen fiyat, tarih ve sipariş numarası yeterlidir. Müşterinizin adına veya telefonuna ihtiyacımız yok.",
        },
        {
          title: "Fiyatı biz izleriz",
          body: "Sitenizdeki fiyatı belirlediğiniz süre boyunca kontrol eder, birkaç saatlik düşüşleri ayırırız.",
        },
        {
          title: "Kararı siz verirsiniz",
          body: "Hangi siparişte ne kadar fark oluştuğunu size listeleriz. Karta iade, kupon veya hediye çekiyle ödersiniz.",
        },
      ],
      rulesTitle: "Kuralları siz koyarsınız",
      rules: [
        ["Süre", "örneğin 14 veya 30 gün"],
        ["Kapsam", "hangi ürünler ve kampanyalar"],
        ["Üst sınır", "ürün, müşteri veya ay başına"],
        ["Ödeme şekli", "karta iade, kupon veya hediye çeki"],
      ],
      todayTitle: "Bugün ne var, ne yok?",
      existsTitle: "Var",
      exists: [
        "Demo mağazada siparişten ödemeye kadar çalışan sistem",
        "Fiyat düşüşünü iki ayrı kontrolde doğrulayan takip",
        "79 ürünün fiyatlarıyla simülasyon: örnek alışverişlerin %4–5’i ödeme koşulunu karşıladı. Alışveriş başına ortalama maliyet, 240 TL üst sınırla fiyatın %0,06–0,10’u, farkın tamamı ödenirse %0,29–0,49’u çıktı. Gerçek sipariş kullanmadık. Sonuçlar 3 günlük izlemeye dayanır (14–20 Kasım 2026), daha uzun sürede maliyet artar.",
      ],
      notYetTitle: "Henüz yok",
      notYet: [
        "Anlaşmalı mağaza",
        "Gerçek parayla yapılmış ödeme",
        "E-ticaret altyapıları için hazır eklenti. Pilotta kurulumu birlikte yaparız.",
      ],
      faqTitle: "Sık sorulanlar",
      faq: [
        {
          q: "Para sizden mi geçiyor?",
          a: "Hayır. Pilotta ödemeyi mağaza yapar. Paranızı biz tutmayız.",
        },
        {
          q: "Kripto para gerekiyor mu?",
          a: "Hayır. Müşterinize lira, kupon veya hediye çekiyle ödersiniz. Solana’yı yalnızca kendi test uygulamamızda kullanıyoruz.",
        },
        {
          q: "Ücreti ne kadar?",
          a: "Henüz belirlemedik. Önce işinize yarayıp yaramadığını birlikte görmek istiyoruz.",
        },
      ],
    },
    judges: {
      title: "CashDiff hakkında",
      model: {
        title: "İş modeli",
        body: "CashDiff alışveriş yapanlar için ücretsizdir. Planlanan modelde mağazalar, CashDiff bağlantısı üzerinden yapılan satışlar için komisyon öder. Bu komisyonlar havuza aktarılır ve fiyat farkı ödemelerini karşılar. 3 günlük simülasyonumuzda ortalama ödeme maliyeti, alışveriş başına 5 USDC üst sınırla satış fiyatının yaklaşık binde biri çıktı. Şu anda komisyonlar yalnızca devnet’te simüle edilmektedir.",
        pilot: "Mağazanızda pilot uygulama başlatmak için bizimle iletişime geçin.",
      },
      solana: {
        title: "Solana ve Seeker altyapısı",
        body: "Mobil uygulamada Mobile Wallet Adapter ve Sign In With Solana ile cüzdanınız üzerinden giriş yapabilirsiniz. CoinGecko verileriyle fiyatları lira ve dolar cinsinden karşılaştırabilirsiniz. CashDiff’in fiyat takip sistemi imzalı fiyat kayıtlarını Solana’ya gönderir. İlk düşüş onaylandığında devnet’te çalışan Anchor programı havuzdan cüzdanınıza en fazla 5 test USDC aktarır. Onay süresi normalde 24 saat, devnet demosunda 20 saniyedir.",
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
          a: "Android uygulamasında Vatan Bilgisayar, MediaMarkt ve demo mağaza alışverişlerinizi koruyabilirsiniz. Bilgisayarda Chrome eklentisi yalnızca demo mağazada koruma sağlar. Vatan, MediaMarkt ve Hepsiburada’da eklenti yalnızca ölçüm için veri kaydeder.",
        },
        {
          q: "Fiyat düştüğünde ödeme ne zaman yapılır?",
          a: "Son 7 gün içinde yaptığınız alışverişleri ekleyebilirsiniz. Fiyatın korumayı etkinleştirdiğiniz andan itibaren 30 gün içinde düşmesi ve normalde en az 24 saat düşük kalması gerekir. Devnet demosunda onay süresi 20 saniyedir. Güncel süreyi havuz sayfasında görebilirsiniz. İkinci kontrol düşüşü doğruladığında CashDiff farkı cüzdanınıza test USDC olarak gönderir. Ödemelerinizi İadeler sekmesinde görebilirsiniz. Bildirimlere izin verdiyseniz telefonunuza da haber gelir.",
        },
        {
          q: "Ödeme tutarı nasıl hesaplanır?",
          a: "İki kontrolde de fiyat, doğrulanmış alışveriş fiyatınızın altında olmalıdır. CashDiff iki fiyattan yüksek olanı alışveriş fiyatınızdan çıkarır. Böylece yalnızca iki kontrolde de görülen düşüş için ödeme alırsınız. CashDiff farkı ödeme anındaki havuz kuruyla test USDC’ye çevirir. Devnet’te alışveriş başına bir kez, en fazla 5 test USDC ödenir. 30 günlük süre içinde fiyat daha da düşerse ek ödeme yapılmaz.",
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
          a: "CashDiff girdiğiniz fiyatı mağazanın ürün sayfasındaki fiyatla karşılaştırır. Aradaki fark yaklaşık %2’yi aşarsa koruma başlatılmaz. Ödeme için fiyat düşüşünün belirlenen aralıkla iki kez doğrulanması gerekir.",
        },
        {
          q: "Hangi bilgilerimi saklıyorsunuz?",
          a: "Web paneline girişte e-posta adresinizi, mobil uygulamaya girişte yalnızca cüzdan adresinizi saklarız. Koruma kaydında ürün, fiyat, tarih ve cüzdan adresi yer alır. Aynı siparişin iki kez korunmasını önlemek için sipariş numaranızın yalnızca dijital özetini saklarız. Demo mağaza kendi siparişlerini numarasıyla kaydeder. Android’de bildirimleri etkinleştirirseniz bildirim anahtarınızı da saklarız.",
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
      stores: "For stores",
      faq: "FAQ",
      about: "About",
      app: "Web dashboard",
      pool: "Pool",
    },
    hero: {
      title: "Price dropped? Get the diff.",
      lead: "We watch the price of what you bought for 30 days. If it drops and stays lower, we send you the difference. You don’t need to make a claim.",
      androidCta: "Get it for Android",
      tryDemo: "Try the demo store",
      openApp: "Open the web dashboard",
      devnet: "We’re in a test phase. Payouts are in test USDC, not real money, up to 5 test USDC per purchase.",
      receipt: {
        paid: "Purchase price",
        qualifying: "Confirmed lower price",
        diff: "Difference",
        usdc: (usdc: string) => `Estimated payout ≈ ${usdc}`,
        caption: (rate: string) =>
          `Example rate: ${rate}. The first confirmed price drop within 30 days determines the payout, up to 5 test USDC.`,
      },
    },
    homeHow: {
      title: "How it works",
      steps: [
        {
          title: "Add your purchase",
          body: "Share the product with CashDiff from the Vatan or MediaMarkt app. To try it, you can also order from our demo store.",
          pictureLabel: "CashDiff app screen showing a protected Wireless Headphones purchase card",
        },
        {
          title: "We watch the price",
          body: "We check it for 30 days. A dip of a few hours doesn’t count. The price normally has to stay lower for 24 hours.",
          pictureLabel: "CashDiff app screen showing the product price dropping below the price paid and staying lower",
        },
        {
          title: "We send you the difference",
          body: "Once the drop is confirmed, the difference arrives in your wallet as test USDC.",
          pictureLabel: "CashDiff app screen showing the confirmed price difference paid out in test USDC",
        },
      ],
      note: "The product and amounts in the pictures are examples.",
      picture: {
        product: "Wireless Headphones",
        store: "Demo Store",
        paid: (amount: string) => `Paid ${amount}`,
        protected: "Protected",
        daysLeft: "30 days left",
        paidLine: (amount: string) => `Price you paid ${amount}`,
        todayLine: (amount: string) => `Today’s price ${amount}`,
        refundPaid: "Refund paid",
        approxUsdc: (amount: string) => `≈ ${amount} test USDC`,
      },
    },
    today: {
      title: "What works today",
      liveTitle: "Available now, with test money",
      live: [
        "Demo store: every step from order to payout",
        "Android app: purchases from Vatan, MediaMarkt and the demo store",
        "Web dashboard: price charts and payouts",
        "Chrome extension: on desktop, for the demo store",
      ],
      nextTitle: "Next",
      next: [
        "First payouts in real money",
        "First pilot stores",
      ],
    },
    homeStores: {
      title: "Do you run a store?",
      body: "If you’d like to pay your customers the difference when something you sold gets cheaper, let’s try it together. We’re looking for our first pilot stores.",
      button: "Contact us",
    },
    liveStrip: {
      heading: "Live numbers from the test pool",
      readAt: (date: string) => `Last read: ${date}`,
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
          short: "Allow notifications and your phone tells you when the difference is paid.",
        },
      ],
      coingeckoCredit: "Data provided by CoinGecko",
    },
    teasers: {
      rules: "Review the 24-hour rule",
      setup: "Android setup guide",
      guide: "Open the setup guide",
      faqLink: "Read the FAQ",
      moreLabel: "More pages",
    },
    how: {
      title: "How it works",
      steps: [
        {
          title: "Share your purchase",
          body: "On Seeker or another Android device, share the product with CashDiff from the Vatan or MediaMarkt app. In the demo store, tap “Protect it in the CashDiff app” on the order page. On desktop, use the Chrome extension’s “Protect” button in the demo store only. CashDiff verifies the store price and records the protection on Solana.",
        },
        {
          title: "CashDiff tracks the price for 30 days",
          body: "CashDiff checks the price again after the confirmation interval, normally 24 hours. If the price remains lower, the drop is confirmed. The first confirmed drop determines the payout.",
        },
        {
          title: "Receive the difference in your wallet",
          body: "CashDiff converts the difference to test USDC at the current exchange rate and sends it to your Solana wallet. The devnet limit is 5 test USDC per purchase. You can see payouts in the Refunds tab. Your phone also notifies you if you allow notifications.",
        },
      ],
      chart: {
        label: "Over 30 days, a brief price drop earns no payout. The first drop that lasts 24 hours qualifies.",
        paid: "Purchase price",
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
          "The devnet demo uses a 20-second interval. Check the pool page for the live setting.",
        poolLink: "See pool rules",
      },
    },
    tryIt: {
      title: "Get started with CashDiff",
      lead: "Try the demo store first. If the price drops within 30 days of activation and stays lower, CashDiff pays up to 5 test USDC per purchase on Solana devnet.",
      needsLabel: "What you need",
      result: "What you’ll see",
      demo: {
        name: "Demo store",
        needs: "CashDiff app or Chrome extension",
        status: "Available",
        body: "Protect an order without making a payment. About a minute later, the demo store lowers that product’s price by itself, so you can see a payout arrive.",
        steps: [
          "In the app, tap “Buy from the demo store” or, on desktop, open the store using the link below.",
          "Select a product.",
          "Complete the demo checkout.",
          "On the order page, tap “Protect it in the CashDiff app” or click “Protect” on desktop.",
          "On mobile, confirm the details on the “Protect a purchase” screen.",
          "The demo store lowers the price after about a minute. The two checks are normally 24 hours apart, or 20 seconds apart in the devnet demo. Then the difference is paid.",
        ],
        result: "Your Android wallet account and web email account are separate. For orders protected in the app, check the Purchases tab. If you used the extension, sign in to the web dashboard with the same email address.",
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
        body: "The app isn’t on Google Play yet. Download the install file (APK) from GitHub and install it on your Android phone.",
        steps: [
          "On your phone, open the download link below and download the .apk file (about 150 MB).",
          "Open the file. If Android asks, allow your browser to install apps.",
          "If you use Phantom, turn on Testnet mode under “Settings > Developer Settings” in Phantom.",
          "Open CashDiff, tap “Buy from the demo store” in the Purchases tab and place a demo order. No real payment is taken.",
          "On the order page, tap “Protect it in the CashDiff app”, check the details and tap “Protect”.",
          "If the app asks, tap “Sign in with wallet”. Your wallet doesn’t need any SOL.",
          "About a minute after you see “Protected”, the demo store lowers the price by itself. After two checks, the difference appears in the Refunds tab.",
        ],
        result: "You can also share products from the Vatan and MediaMarkt apps. The price you enter must be within about 2% of the store price.",
        link: "Download the APK",
        sourceLink: "Build from source",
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
    stores: {
      title: "Price protection for stores",
      lead: "When a customer sees something they bought get cheaper a few days later, they either return it and buy it again or write to you. CashDiff finds the orders where the price dropped and works out the difference. You make the payment, your own way.",
      status: "The version for stores is in its pilot phase. We’re looking for the first stores.",
      writeButton: "Write to us",
      emailSubject: "Store pilot",
      demoButton: "See the demo store",
      pilotTitle: "How the pilot works",
      pilotSteps: [
        {
          title: "You share the order details",
          body: "The product, the price paid, the date and the order number are enough. We don’t need your customer’s name or phone number.",
        },
        {
          title: "We watch the price",
          body: "We check the price on your site for as long as you choose and leave out dips of a few hours.",
        },
        {
          title: "You decide",
          body: "We list which order is owed how much. You pay by card refund, coupon or gift card.",
        },
      ],
      rulesTitle: "You set the rules",
      rules: [
        ["Period", "for example 14 or 30 days"],
        ["Scope", "which products and campaigns"],
        ["Limit", "per product, customer or month"],
        ["Payment", "card refund, coupon or gift card"],
      ],
      todayTitle: "What exists today and what doesn’t",
      existsTitle: "Exists",
      exists: [
        "A working system from order to payout in our demo store",
        "Tracking that confirms a price drop in two separate checks",
        "A simulation using prices for 79 products: 4–5% of the sample purchases qualified. The average cost per purchase was 0.06–0.10% of the price with a 240 TL cap, or 0.29–0.49% if the full difference is paid. We didn’t use real orders. The results cover 3 days of tracking (14–20 November 2026), and a longer period costs more.",
      ],
      notYetTitle: "Not yet",
      notYet: [
        "A partner store",
        "A payment made with real money",
        "A ready plugin for e-commerce platforms. In the pilot we set it up together.",
      ],
      faqTitle: "Common questions",
      faq: [
        {
          q: "Does the money go through you?",
          a: "No. In the pilot the store makes the payment. We don’t hold your money.",
        },
        {
          q: "Is crypto needed?",
          a: "No. You pay your customer in lira, by coupon or by gift card. We use Solana only in our own test app.",
        },
        {
          q: "How much does it cost?",
          a: "We haven’t decided yet. First we want to see together whether it helps you.",
        },
      ],
    },
    judges: {
      title: "About CashDiff",
      model: {
        title: "Business model",
        body: "CashDiff is free for shoppers. Under the proposed model, stores would pay a commission on sales through CashDiff links. These commissions would fund the pool that covers price differences. In our 3-day simulation, the average payout cost was about 0.1% of the purchase price with a cap of 5 USDC per purchase. CashDiff currently simulates commissions on devnet.",
        pilot: "Contact us to discuss a pilot for your store.",
      },
      solana: {
        title: "Solana and Seeker",
        body: "The mobile app uses Mobile Wallet Adapter and Sign In With Solana for wallet sign-in. CoinGecko data lets shoppers compare prices in lira and dollars. CashDiff records signed price observations on Solana. Once the first price drop is confirmed, the Anchor program transfers up to 5 test USDC from the pool to the shopper’s wallet. Confirmation normally takes 24 hours, or 20 seconds in the devnet demo.",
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
          a: "The Android app protects purchases from Vatan Bilgisayar, MediaMarkt and the demo store. On desktop, the Chrome extension protects only demo store orders. At Vatan, MediaMarkt and Hepsiburada, the extension only records data for measurement.",
        },
        {
          q: "When will I receive a payout after a price drop?",
          a: "You can add purchases made in the last 7 days. The price must drop within 30 days of activating protection and normally remain lower for at least 24 hours. The devnet demo uses a 20-second interval. The pool page shows the current setting. Once the second check confirms the drop, CashDiff sends test USDC to your wallet. You can see payouts in the Refunds tab. Your phone also notifies you if you allow notifications.",
        },
        {
          q: "How is the payout calculated?",
          a: "Both price checks must be below your verified purchase price. CashDiff subtracts the higher of the two prices from your verified purchase price, so you receive only the drop that held across both checks. It converts the difference to test USDC at the pool’s rate at payment. Each purchase qualifies for one payout of up to 5 test USDC on devnet. Further price drops during the 30 days do not increase the payout.",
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
