// Homepage words that i18n-copy.ts has no string for. Both languages have the same shape.

const tr = {
  heroAlt: "Güneş alan bir rafta lacivert kulaklık ve CashDiff açık bir telefon",
  day: {
    title: "Bir alışverişi 30 gün boyunca izleyin",
    lead: "Grafik üzerinde sürükleyin. Bu bir örnektir, ödeme kuralları gerçektir.",
    leadScroll:
      "Sayfayı kaydırdıkça günler ilerler; grafiği de sürükleyebilirsiniz. Bu bir örnektir, ödeme kuralları gerçektir.",
    day: (n: number) => `${n}. gün`,
    range: "Koruma günü",
    paid: "Ödediğiniz tutar",
    start: "Koruma başlangıcı",
    end: "30. gün",
    rate: (rate: string) => `Örnek kur: ${rate} = 1 USDC.`,
    states: {
      watching: { name: "Korunuyor", text: "Fiyat değişmedi. CashDiff kontrol etmeye devam ediyor." },
      brief: { name: "Kısa düşüş ödenmez", text: "Fiyat gece düştü, sabah eski düzeyine döndü. Bu düşüş sayılmaz." },
      found: { name: "Düşük fiyat görüldü", text: "Yeni fiyat {low}. CashDiff 24 saat sonra yeniden kontrol eder." },
      paid: { name: "Ödendi", text: "İkinci kontrolde fiyat hâlâ düşüktü. Fark cüzdana gönderildi: {diff}." },
      done: {
        name: "Ödeme tamamlandı",
        text: "Fiyat yeniden düştü. Her alışveriş için bir kez ödeme yapılır; tutarı ilk onaylanan düşüş belirler.",
      },
    },
  },
  lanes: {
    briefly: "Sabah eski fiyatına döndü",
    notPaid: "Ödenmez",
    held: "İkinci kontrolde hâlâ düşük",
    paid: "Ödenir",
  },
  fx: {
    title: "Fiyat mı arttı, lira mı düştü?",
    lead: "Android uygulaması her fiyatı hem lira hem dolar olarak gösterir. Böylece ikisini ayırt edebilirsiniz.",
    verdict: "Fiyat aslında artmadı, lira düştü.",
    lira: "TL’de",
    dollar: "Dolarda",
    liraChange: "+%8,0",
    dollarChange: "−%0,4",
    example: "Örnek ürün, son 30 gün",
  },
  stores: {
    title: "Şu anda nerede çalışıyor?",
    cols: ["Mağaza", "Android uygulaması", "Chrome eklentisi"],
    protects: "Alışverişi korur",
    records: "Yalnızca fiyat kaydeder",
    unsupported: "Henüz desteklenmiyor",
    demo: "Demo mağaza",
    note: "Rehberde telefon ve bilgisayar için adımlar var.",
  },
  pool: {
    title: "Ödeme havuzu herkese açık",
    lead: "Her ödeme, Solana devnet’te herkesin inceleyebildiği bir havuzdan yapılır. CashDiff alışveriş yapanlar için ücretsizdir.",
    note: "Devnet’te test USDC.",
  },
  faq: {
    title: "Sorular",
    real: {
      q: "CashDiff gerçek para ile ödeme yapıyor mu?",
      a: "Hayır. CashDiff şu anda Solana devnet’te alışveriş başına en fazla 5 test USDC öder. Tüm adımları demo mağazada deneyebilirsiniz.",
    },
    amount: {
      q: "Ödeme tutarı nasıl hesaplanır?",
      a: "İki kontrolde de fiyat, doğrulanmış alışveriş fiyatınızın altında olmalıdır. CashDiff iki fiyattan yüksek olanı ödediğiniz tutardan çıkarır ve farkı test USDC’ye çevirir. Alışveriş başına bir kez ödeme yapılır.",
    },
    later: {
      q: "Aldıktan sonra ne kadar süre içinde ekleyebilirim?",
      a: "Son 7 gün içinde yaptığınız alışverişleri ekleyebilirsiniz. 30 günlük süre, korumayı etkinleştirdiğinizde başlar.",
    },
  },
};

export type HomeCopy = typeof tr;

const en: HomeCopy = {
  heroAlt: "Navy headphones on a sunlit shelf next to a phone running CashDiff",
  day: {
    title: "Follow one purchase for 30 days",
    lead: "Drag along the chart. This is an example, using the real payout rules.",
    leadScroll: "Scroll to move through the days, or drag along the chart. This is an example; the payout rules are real.",
    day: (n: number) => `Day ${n}`,
    range: "Day of protection",
    paid: "Purchase price",
    start: "Protection starts",
    end: "Day 30",
    rate: (rate: string) => `Example rate: ${rate} = $1.`,
    states: {
      watching: { name: "Protected", text: "The price is unchanged. CashDiff keeps checking." },
      brief: { name: "Brief drop, no payout", text: "The price fell overnight and was back by morning, so it doesn’t count." },
      found: { name: "Lower price found", text: "It has dropped to {low}. CashDiff checks again after 24 hours." },
      paid: { name: "Paid", text: "The price was still lower at the second check, so {diff} went to the wallet." },
      done: {
        name: "Already paid",
        text: "The price fell again. Each purchase gets one payout, set by the first confirmed drop.",
      },
    },
  },
  lanes: {
    briefly: "Back up by morning",
    notPaid: "No payout",
    held: "Still lower at the second check",
    paid: "Paid",
  },
  fx: {
    title: "Did the price rise, or did the lira fall?",
    lead: "The Android app shows every price in lira and in dollars, so you can tell the two apart.",
    verdict: "The price didn’t really rise, the lira fell.",
    lira: "In lira",
    dollar: "In dollars",
    liraChange: "+8.0%",
    dollarChange: "−0.4%",
    example: "Example product, last 30 days",
  },
  stores: {
    title: "Where it works today",
    cols: ["Store", "Android app", "Chrome extension"],
    protects: "Protects purchases",
    records: "Records prices only",
    unsupported: "Not supported yet",
    demo: "Demo store",
    note: "The setup guide covers phone and desktop.",
  },
  pool: {
    title: "The payout pool is public",
    lead: "Every payout comes from a pool on Solana devnet that anyone can check. CashDiff is free for shoppers.",
    note: "Test USDC on devnet.",
  },
  faq: {
    title: "Questions",
    real: {
      q: "Does CashDiff pay real money?",
      a: "No. CashDiff currently pays up to 5 test USDC per purchase on Solana devnet. You can try the full process in the demo store.",
    },
    amount: {
      q: "How is the payout calculated?",
      a: "Both price checks must be below your verified purchase price. CashDiff subtracts the higher of the two from what you paid, then converts the difference to test USDC. Each purchase qualifies for one payout.",
    },
    later: {
      q: "How long after buying can I add a purchase?",
      a: "You can add purchases made in the last 7 days. The 30 days start when you activate protection.",
    },
  },
};

export const homeCopy = { tr, en };
