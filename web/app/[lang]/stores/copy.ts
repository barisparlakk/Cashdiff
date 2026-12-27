const tr = {
  title: "Fiyat düşünce ürün geri mi geliyor?",
  lead: "İndirimden sonra ürünü iade edip yeniden alan bir müşteriniz oldu mu? Son örneği dinleyip fiyat farkını karşılamanın maliyetini iadeyle karşılaştırmak istiyoruz.",
  contact: "Örneği paylaşın",
  demo: "Demo rehberi",
  status: "Araştırma aşamasındayız. Bu örnekte gerçek sipariş veya ödeme yok.",
  example: {
    title: "Örnek sipariş",
    product: "Kablosuz kulaklık",
    unit: "Birim fiyatı",
    lower: "Yeni birim fiyatı",
    difference: "Ürün başına fark",
    returned: "Kaç ürün iade edildi?",
    counts: ["Hiçbiri", "1 ürün", "2 ürün"],
    stage: "İade süreci",
    stages: { open: "Süre dolmadı", review: "İncelemede", confirmed: "Onaylandı" },
    estimate: "Tahmini fark",
    eligible: "Ödenebilir tutar",
    none: "İki ürün de iade edildi. Fiyat farkı ödenmez.",
    details: {
      open: "Fiyat farkı kaydedilir. İade süresi dolmadan ödeme yapılmaz.",
      review: "Süre doldu. Mağaza, müşteride kalan ürünleri ve açık iade olmadığını doğrulamalı.",
      confirmed: "Süre doldu ve mağaza doğruladı. Yalnızca müşteride kalan ürünler hesaba katılır.",
    },
  },
  planTitle: "Bir mağaza pilotu nasıl çalışabilir?",
  planLead: "İlk adım, geçmiş siparişleri mağazanın kendi ortamında incelemek. Bu aşamada müşterilere ödeme yapılmaz.",
  steps: [
    {
      title: "Fiyat düşüşünü kaydedin",
      body: "Aynı ürünün aynı seçeneği için siparişteki net fiyatı, doğrulanan düşük fiyatla karşılaştırın. Varsa daha önce karşılanan farkı çıkarın.",
    },
    {
      title: "Müşteride kalan adedi doğrulayın",
      body: "Her ürünün iade süresi dolana kadar tutar tahmini kalır. İptal ve iadeleri çıkarın. Açık iade veya itiraz varsa işlemi bekletin.",
    },
    {
      title: "Her ürün için tek ödeme planlayın",
      body: "Ödemeli bir pilotta mağaza son durumu doğruladıktan sonra yalnızca kalan ürünler için ödeme yapılır. Sonradan kabul edilen iadeleri mağaza normal sürecinde ele alır.",
    },
  ],
  conditions: "Finansman, üst sınır, ödeme yöntemi ve geç iadelerin maliyetini kimin karşılayacağı pilot öncesinde birlikte belirlenir.",
  researchTitle: "Fiyat geçmişi ne söylüyor?",
  researchLead: "80 ürünün fiyat geçmişiyle 1.842 örnek alışveriş için 30 günlük korumayı simüle ettik. Gerçek sipariş veya iade verisi kullanmadık.",
  researchNote: "5 test USDC üst sınırını kullandık. Örneklem ağırlıklı olarak elektronik ürünlerden oluşuyor ve Black Friday’i kapsıyor. Bu sonuçlar mağazanızın iade oranını veya tasarrufunu göstermez.",
  study: "Yöntemi ve belirsizlikleri görün",
  contactTitle: "Son vakayı 10 dakikada konuşalım",
  contactLead: "Müşteri ne istedi, ekibiniz nasıl yanıt verdi? İade ve yeniden satın alma olduysa hangi adımlar zaman aldı? Böyle bir durum yaşanmadıysa bunu da bilmek isteriz.",
  mail: "E-posta ile de ulaşabilirsiniz.",
};

export type StoreCopy = typeof tr;

const en: StoreCopy = {
  title: "Do price drops lead to returns?",
  lead: "Has a shopper ever returned an item just to buy it again for less? We’d like to hear about the last case and compare the cost of a price adjustment with the cost of a return.",
  contact: "Share a case",
  demo: "Demo guide",
  status: "We’re researching a pilot. This example uses no real orders or payments.",
  example: {
    title: "Example order",
    product: "Wireless headphones",
    unit: "Unit price",
    lower: "New unit price",
    difference: "Difference per item",
    returned: "How many items were returned?",
    counts: ["None", "1 item", "2 items"],
    stage: "Return status",
    stages: { open: "Window open", review: "In review", confirmed: "Confirmed" },
    estimate: "Estimated difference",
    eligible: "Eligible now",
    none: "Both items were returned. No price adjustment is due.",
    details: {
      open: "The drop is recorded. Payment waits until the return window closes.",
      review: "The window closed. The store still needs to confirm the items kept and resolve any open returns.",
      confirmed: "The window closed and the store confirmed the order. Only the items kept count.",
    },
  },
  planTitle: "How could a store pilot work?",
  planLead: "We’d start by studying past orders inside the store’s own system. No money would change hands at this stage.",
  steps: [
    {
      title: "Record the price drop",
      body: "Compare the net price paid for the exact variant with its confirmed lower price. Subtract any price adjustments already credited.",
    },
    {
      title: "Confirm what the shopper kept",
      body: "Keep the estimate pending through each item’s return window. Exclude cancelled and returned units. Wait for open returns or disputes to close.",
    },
    {
      title: "Plan one adjustment per item",
      body: "A funded pilot would pay only for retained items after the store confirms the final order. The store would handle any late return under its usual process.",
    },
  ],
  conditions: "Before a funded pilot, we’d agree on funding, limits, how to pay and who covers late returns.",
  researchTitle: "What do price histories tell us?",
  researchLead: "We simulated 30 days of protection for 1,842 purchases across 80 products. We used no actual orders or returns.",
  researchNote: "We applied a 5 test USDC cap. The sample was mostly electronics and included Black Friday. These figures can’t predict your store’s return rate or savings.",
  study: "See the method and uncertainty",
  contactTitle: "Tell us about the last case in 10 minutes",
  contactLead: "What did the shopper ask for? How did your team respond? If they returned and reordered, what took time? We’d also like to hear if this has never happened.",
  mail: "You can also reach us by email.",
};

export const storeCopy = { tr, en };
