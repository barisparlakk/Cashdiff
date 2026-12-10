// Front-page copy in Turkish and English. Turkish is the default (docs/PRODUCT.md:
// "English brand, Turkish UI and slogans"); English is for visitors whose browser asks for it,
// or anyone who picks it with the TR/EN switch (saved in the `lang` cookie).
// Turkish copy never puts a suffix right after a variable; sentences are built around them.

export type Lang = "tr" | "en";
export const LANG_COOKIE = "lang";

export type WaitlistError = "invalid_request" | "invalid_email" | "consent_required" | "not_open" | "server_error" | "offline";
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
    nav: { label: "Sayfa", how: "Nasıl çalışır", try: "Dene", numbers: "Rakamlar", faq: "SSS", judges: "Jüri için" },
    hero: {
      title: "Fiyat düşerse, farkı cebine.",
      lead: "Bir şey aldın, sonra fiyatı düştü mü? CashDiff fiyatı 30 gün izler ve farkı Solana’da cüzdanına USDC olarak öder. Senin bir şey yapmana gerek yok.",
      tryDemo: "Demo mağazada dene",
      openApp: "Paneli aç",
      devnet: "Şu an Solana devnet’te, test USDC ile çalışıyor.",
      receipt: {
        paid: "Ödediğin",
        lowest: "En düşük fiyat",
        diff: "Fark",
        usdc: (usdc: string) => `≈ ${usdc} cüzdanına`,
        caption: "Örnek: 30 gün içinde fiyatı düşen bir kulaklık.",
      },
    },
    how: {
      title: "Nasıl çalışır",
      steps: [
        {
          title: "Alışverişini yap",
          body: "CashDiff eklentisi açıkken alışveriş yap ve sipariş sayfasında “Korumaya al” düğmesine tıkla. Ajan fiyatı mağazada kontrol eder ve korumayı Solana’ya yazar.",
        },
        {
          title: "30 gün izleriz",
          body: "Fiyat düşer ve en az 24 saat düşük kalırsa farkı alırsın. Birkaç saatlik gece indirimleri sayılmaz.",
        },
        {
          title: "Fark cüzdanına gelir",
          body: "Fark, ödeme anındaki kurla USDC’ye çevrilip cüzdanına gönderilir. Alışveriş başına en fazla 5 USDC. Kripto cüzdanın yoksa Google veya e-postanla bir tane açabilirsin.",
        },
      ],
      chart: {
        label: "30 günlük bir fiyat grafiği: birkaç saatlik bir gece düşüşü ödenmez, 24 saat süren bir düşüş ödenir.",
        paid: "Ödediğin fiyat",
        shortDip: "Birkaç saat: ödenmez",
        held: "24 saat",
        payout: "Ödenir",
        start: "Alış",
        end: "30. gün",
      },
      why: {
        title: "Neden 24 saat?",
        body: "Vatan ve MediaMarkt’ta birçok ürün yalnızca gece yarısı daha ucuz görünüyor ve sabah eski fiyatına dönüyor. 24 saat kuralı bu dalgalanmalara ödeme yapmaz. Gerçek bir düşüş ise ertesi gün de orada olur.",
      },
    },
    video: {
      title: "Demoyu izle",
      soon: "Demo videosu 28 Kasım’da burada olacak.",
      frameTitle: "CashDiff demo videosu",
    },
    tryIt: {
      title: "Kendin dene",
      demo: {
        name: "Demo mağaza",
        body: "Gerçek bir mağaza gibi çalışır. Yönetici fiyatı düşürünce indirim sayfada görünür ve koruma devreye girer.",
        link: "Demo mağazayı aç",
      },
      extension: {
        name: "Chrome eklentisi",
        body: "Henüz Chrome Web Mağazası’nda değil. Kodu indir, chrome://extensions sayfasında Geliştirici modunu aç, “Paketlenmemiş öğe yükle” düğmesine tıkla ve “extension” klasörünü seç.",
        link: "Kurulum adımları",
      },
      app: {
        name: "Panel",
        body: "Korunan alışverişlerin, fiyat grafikleri, düşüşün durumu ve ödemelerin. Ödeme cüzdanı olarak Phantom’u bağla ya da Google veya e-postayla yeni bir cüzdan aç.",
        link: "Paneli aç",
      },
      pool: {
        name: "Havuz",
        body: "Rezerv, kurallar ve zincirdeki her koruma, devnet’ten canlı.",
        link: "Havuzu gör",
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
        testers: "Test kullanıcısı",
      },
      ratePerUsdc: (tl: string) => `${tl} = 1 USDC`,
      liveNote: "Solana devnet’ten okundu.",
      poolLink: "Havuzun ayrıntıları",
    },
    judges: {
      title: "Jüri için",
      model: {
        title: "İş modeli",
        body: "Kullanıcıya ücretsiz. Mağaza, CashDiff linkiyle gelen satış için komisyon öder; komisyon havuza girer ve ödemeleri karşılar. Ölçtüğümüz ödeme maliyeti fiyatın yaklaşık binde biri: komisyonun karşılaması gereken tutar bu.",
      },
      solana: {
        title: "Solana üzerinde",
        body: "Anchor programı devnet’te çalışıyor. Ajan fiyatları zincire imzalayarak yazar; program, en az 24 saat arayla iki düşük fiyat görünce USDC’yi havuzdan doğrudan cüzdana öder.",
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
          q: "CashDiff ücretli mi?",
          a: "Hayır, kullanıcı için ücretsiz. Mağaza, CashDiff üzerinden gelen satış için komisyon öder; bu komisyon havuza girer ve ödemeleri karşılar.",
        },
        {
          q: "Şu an gerçek para mı ödüyor?",
          a: "Henüz değil. CashDiff şu an Solana devnet’te, test USDC ile çalışıyor. Her adımı demo mağazada deneyebilirsin. Gerçek mağazalarda açıldığında bekleme listesine haber vereceğiz.",
        },
        {
          q: "Hangi mağazalarda çalışıyor?",
          a: "Şimdilik Vatan Bilgisayar, MediaMarkt ve demo mağazada. Trendyol, Hepsiburada ve diğerleri henüz desteklenmiyor.",
        },
        {
          q: "Fiyat düştü. Ne zaman ödenir?",
          a: "Alıştan sonraki 30 gün içinde fiyat düşer ve en az 24 saat düşük kalırsa ödenir. Ajan düşüşü ikinci kez gördüğünde Solana’daki program farkı hemen cüzdanına gönderir.",
        },
        {
          q: "Ne kadar geri alırım?",
          a: "Ödediğin fiyat ile en az 24 saat düşük kalan fiyat arasındaki farkı. Fark, ödeme anındaki kurla USDC’ye çevrilir. Alışveriş başına bir kez, ilk böyle düşüşte ödenir; sonra fiyat daha da düşerse ikinci ödeme yapılmaz. Alışveriş başına en fazla 5 USDC ödenir.",
        },
        {
          q: "Fiyat yükselirse ne olur?",
          a: "Hiçbir şey. Yalnızca düşüşler ödenir; sana bir maliyeti yok.",
        },
        {
          q: "Kripto cüzdanım yok. Ne yapmalıyım?",
          a: "Panelde Google veya e-postanla birkaç saniyede bir cüzdan açabilirsin. Phantom kullanıyorsan onu da bağlayabilirsin.",
        },
        {
          q: "Biri yanlış fiyat yazıp para alabilir mi?",
          a: "Hayır. Fiyatı ajan mağazanın sayfasından kendisi okur. Yazdığın fiyat onunkiyle tutmazsa koruma açılmaz. Düşüş de en az 24 saat arayla iki kez görülmelidir.",
        },
        {
          q: "Hangi bilgilerimi saklıyorsunuz?",
          a: "Giriş için e-postanı, korumalar için ürünü, fiyatı, tarihi ve cüzdan adresini. Sipariş numaranı saklamayız; yalnızca aynı sipariş iki kez korunmasın diye bir özetini tutarız. Uygulamada bildirimleri açarsan telefonunun bildirim jetonunu da saklarız.",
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
      made: "Dev3pack hackathonu için yapıldı, 27–29 Kasım 2026.",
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
    nav: { label: "Page", how: "How it works", try: "Try it", numbers: "Numbers", faq: "FAQ", judges: "For the judges" },
    hero: {
      title: "Price dropped? Get the diff.",
      lead: "Bought something and then the price fell? CashDiff watches the price for 30 days and pays the difference to your wallet in USDC on Solana. You don’t have to do a thing.",
      tryDemo: "Try the demo store",
      openApp: "Open the dashboard",
      devnet: "Running on Solana devnet with test USDC for now.",
      receipt: {
        paid: "You paid",
        lowest: "Lowest price",
        diff: "Difference",
        usdc: (usdc: string) => `≈ ${usdc} to your wallet`,
        caption: "Example: headphones that got cheaper within 30 days.",
      },
    },
    how: {
      title: "How it works",
      steps: [
        {
          title: "Buy as usual",
          body: "Shop with the CashDiff extension on and click “Protect” on the order page. The agent checks the price at the store and writes the protection to Solana.",
        },
        {
          title: "We watch for 30 days",
          body: "If the price drops and stays down for at least 24 hours, you get the difference. Night-time dips that last a few hours don’t count.",
        },
        {
          title: "The difference lands in your wallet",
          body: "It’s converted to USDC at the rate when the payout is made and sent to your wallet. Up to 5 USDC per purchase. No crypto wallet? Open one with Google or email.",
        },
      ],
      chart: {
        label: "A 30-day price chart: a night-time dip of a few hours isn’t paid, a drop that lasts 24 hours is.",
        paid: "What you paid",
        shortDip: "A few hours: not paid",
        held: "24 hours",
        payout: "Paid",
        start: "Bought",
        end: "Day 30",
      },
      why: {
        title: "Why 24 hours?",
        body: "At Vatan and MediaMarkt, many products only look cheaper around midnight and are back to the old price by morning. The 24-hour rule doesn’t pay on those swings. A real drop is still there the next day.",
      },
    },
    video: {
      title: "Watch the demo",
      soon: "The demo video goes here on 28 November.",
      frameTitle: "CashDiff demo video",
    },
    tryIt: {
      title: "Try it yourself",
      demo: {
        name: "Demo store",
        body: "Works like a real shop. When the admin lowers a price, the discount shows on the page and the protection kicks in.",
        link: "Open the demo store",
      },
      extension: {
        name: "Chrome extension",
        body: "Not on the Chrome Web Store yet. Download the code, turn on Developer mode at chrome://extensions, click “Load unpacked” and pick the “extension” folder.",
        link: "Install steps",
      },
      app: {
        name: "Dashboard",
        body: "Your protected purchases, price charts, drop progress and payouts. For payouts, connect Phantom or open a new wallet with Google or email.",
        link: "Open the dashboard",
      },
      pool: {
        name: "Pool",
        body: "Reserves, rules and every protection on-chain, live from devnet.",
        link: "See the pool",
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
        testers: "Testers",
      },
      ratePerUsdc: (tl: string) => `${tl} = 1 USDC`,
      liveNote: "Read from Solana devnet.",
      poolLink: "Pool details",
    },
    judges: {
      title: "For the judges",
      model: {
        title: "Business model",
        body: "Free for users. Stores pay a commission on sales that come through a CashDiff link; it goes into the pool and covers the payouts. The payout cost we measured is about a tenth of a percent of the price: that’s what the commission has to cover.",
      },
      solana: {
        title: "Built on Solana",
        body: "An Anchor program on devnet. The agent writes signed prices on-chain; when two lower prices at least 24 hours apart are on-chain, the program pays USDC from the pool straight to the wallet.",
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
          q: "Does CashDiff cost anything?",
          a: "No, it’s free for shoppers. The store pays a commission on sales that come through CashDiff; that commission goes into the pool and covers the payouts.",
        },
        {
          q: "Does it pay real money yet?",
          a: "Not yet. CashDiff runs on Solana devnet with test USDC for now. You can try every step in the demo store. We’ll tell the waitlist when it opens on real stores.",
        },
        {
          q: "Which stores does it work with?",
          a: "Vatan Bilgisayar, MediaMarkt and the demo store for now. Trendyol, Hepsiburada and others aren’t supported yet.",
        },
        {
          q: "The price dropped. When do I get paid?",
          a: "If the price drops within 30 days of your purchase and stays down for at least 24 hours. When the agent sees the drop the second time, the program on Solana sends the difference to your wallet right away.",
        },
        {
          q: "How much do I get back?",
          a: "The difference between what you paid and a lower price that held for at least 24 hours, converted to USDC at the rate when it’s paid. It pays once per purchase, on the first such drop; if the price falls further later, there’s no second payout. Up to 5 USDC per purchase.",
        },
        {
          q: "What if the price goes up?",
          a: "Nothing happens. Only drops are paid, and it never costs you anything.",
        },
        {
          q: "I don’t have a crypto wallet. What do I do?",
          a: "Open one in the dashboard with Google or your email in a few seconds. If you use Phantom, you can connect that instead.",
        },
        {
          q: "Can someone type a fake price and get paid?",
          a: "No. The agent reads the price from the store’s page itself. If the price you enter doesn’t match, the purchase isn’t protected. A drop also has to show up twice, at least 24 hours apart.",
        },
        {
          q: "What do you keep about me?",
          a: "Your email to sign in, and for each protection the product, the price, the date and your wallet address. We don’t keep your order number, only a fingerprint of it so the same order can’t be protected twice. If you turn on notifications in the app, we also keep your phone’s notification token.",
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
      made: "Built for the Dev3pack hackathon, 27–29 November 2026.",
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
