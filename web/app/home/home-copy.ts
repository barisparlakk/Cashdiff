// Homepage words that i18n-copy.ts has no string for. Both languages have the same shape.

const tr = {
  heroAlt: "Güneş alan bir rafta lacivert kulaklık ve CashDiff açık bir telefon",
  stepSummary: [
    "Vatan veya MediaMarkt uygulamasından ürünü CashDiff ile paylaşın. Demo mağazada sipariş ekranından da ekleyebilirsiniz.",
    "Başlangıçta mağazadaki fiyatı kaydederiz. Fiyat düşerse 30 gün içinde iki ayrı kontrolle doğrularız.",
    "İlk doğrulanan düşüşte en fazla 5 test USDC alırsınız. Android’de ödemeyi İadeler sekmesinden takip edin.",
  ],
  day: {
    title: "30 günlük fiyat takibi",
    lead: "Örneği incelemek için grafiği sürükleyin veya bir gün seçin.",
    leadScroll:
      "Örnekteki fiyatı izlemek için kaydırın veya bir gün seçin.",
    day: (n: number) => `${n}. gün`,
    range: "Koruma günü",
    paid: "Başlangıç fiyatı",
    start: "Koruma başlangıcı",
    end: "30. gün",
    rate: (rate: string) => `Örnek kur: ${rate} = 1 USDC.`,
    diffLabel: "Fiyat farkı",
    payoutLabel: "Ödeme",
    milestonesLabel: "Örnek günler",
    milestones: {
      brief: "Geçici",
      found: "Düşüş",
      paid: "Ödendi",
      done: "Bitiş",
    },
    states: {
      watching: { name: "Korunuyor", text: "Fiyat değişmedi. CashDiff kontrol etmeye devam ediyor." },
      brief: { name: "Kısa düşüş ödenmez", text: "Fiyat gece düştü, sabah eski düzeyine döndü." },
      found: { name: "Düşük fiyat görüldü", text: "Yeni fiyat {low}. İkinci kontrol 24 saat sonra." },
      paid: {
        name: "Ödendi",
        text: "Fiyat hâlâ düşük. Fark test USDC olarak cüzdana yattı.",
      },
      done: {
        name: "Ödeme tamamlandı",
        text: "Fiyat tekrar düştü. İlk ödeme değişmez, ikinci ödeme yapılmaz.",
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
    example: "Temsili örnek, gerçek fiyat değildir",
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
      a: "Koruma başladığında mağazada görülen fiyattan iki düşük fiyatın yüksek olanını çıkarırız. İlk onaylanan düşüş için en fazla 5 test USDC ödenir.",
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
  stepSummary: [
    "Share a product from the Vatan or MediaMarkt app with CashDiff. In the demo store, you can start from the order screen.",
    "We record the store’s price when protection starts. A lower price must be seen twice within those 30 days.",
    "The first confirmed drop pays up to 5 test USDC. On Android, check Refunds for the payment.",
  ],
  day: {
    title: "30 days of price tracking",
    lead: "Drag the chart or choose a day to explore the example.",
    leadScroll:
      "Scroll or choose a day to see when a drop qualifies in this example.",
    day: (n: number) => `Day ${n}`,
    range: "Day of protection",
    paid: "Starting price",
    start: "Protection starts",
    end: "Day 30",
    rate: (rate: string) => `Example rate: ${rate} = $1.`,
    diffLabel: "Price difference",
    payoutLabel: "Payout",
    milestonesLabel: "Key days",
    milestones: {
      brief: "Brief",
      found: "Drop",
      paid: "Paid",
      done: "End",
    },
    states: {
      watching: { name: "Protected", text: "The price is unchanged. CashDiff keeps checking." },
      brief: { name: "Brief drop, no payout", text: "The price fell overnight and bounced back by morning." },
      found: { name: "Lower price found", text: "Now {low}. CashDiff checks again in 24 hours." },
      paid: {
        name: "Paid",
        text: "The price stayed low. The wallet received test USDC.",
      },
      done: {
        name: "Already paid",
        text: "The price fell again. The first payout stands. There’s no second payment.",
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
    example: "Illustrative example, not real prices",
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
      a: "We subtract the higher of the two lower prices from the store price recorded when protection began. The first confirmed drop pays up to 5 test USDC.",
    },
    later: {
      q: "How long after buying can I add a purchase?",
      a: "You can add purchases made in the last 7 days. The 30 days start when you activate protection.",
    },
  },
};

export const homeCopy = { tr, en };
