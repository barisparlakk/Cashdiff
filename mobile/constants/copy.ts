// Every user-facing string in one place, Turkish first. English follows the same keys, so a
// language switch in Settings only has to pick the object.

export const copy = {
  tr: {
    tabs: { purchases: 'Alışverişler', refunds: 'İadeler', settings: 'Ayarlar' },
    purchases: {
      title: 'Alışverişler',
      empty: 'Henüz takip edilen alışveriş yok.',
      hint: 'Bir mağaza uygulamasında ürünü paylaş ve CashDiff’i seç. Fiyat 30 gün içinde düşerse farkı USDC olarak cüzdanına öderiz.',
    },
    refunds: {
      title: 'İadeler',
      empty: 'Henüz iade yok.',
      hint: 'Bir fiyat düştüğünde iaden burada ve cüzdanında görünür.',
    },
    settings: { title: 'Ayarlar' },
  },
  en: {
    tabs: { purchases: 'Purchases', refunds: 'Refunds', settings: 'Settings' },
    purchases: {
      title: 'Purchases',
      empty: 'No tracked purchases yet.',
      hint: 'Share a product from a store app and pick CashDiff. If the price drops within 30 days, we pay the difference to your wallet in USDC.',
    },
    refunds: {
      title: 'Refunds',
      empty: 'No refunds yet.',
      hint: 'When a price drops, your refund shows up here and in your wallet.',
    },
    settings: { title: 'Settings' },
  },
} as const

export type Lang = keyof typeof copy

/** Turkish users first. Settings will let the user switch. */
export const t = copy.tr
