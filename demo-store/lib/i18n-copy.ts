// Store copy in Turkish and English. The switch in the header sets the `lang` cookie (lib/i18n.ts
// reads it). Only what people see changes: JSON-LD and data-cashdiff-* attributes stay Turkish and
// identical in both languages, because the agent and the extension read them.
export type Lang = 'tr' | 'en';
export const LANGS: Lang[] = ['tr', 'en'];
export const LANG_COOKIE = 'lang';

/** A `?lang=` value from a link: only "tr" or "en" count, anything else is ignored. */
export function cleanLang(v: string | null | undefined): Lang | null {
  return v === 'tr' || v === 'en' ? v : null;
}

/** English names for the seed catalog, by slug. Products not listed keep their Turkish text. */
const PRODUCTS_EN: Record<string, { name: string; description: string }> = {
  'aurora-anc-kablosuz-kulaklik': {
    name: 'Aurora ANC Wireless Over-Ear Headphones',
    description: 'Active noise cancelling, 40-hour battery, fast charging and a foldable design.',
  },
  'pulse-2-akilli-saat': {
    name: 'Pulse 2 Smartwatch 44 mm',
    description: 'AMOLED display, heart-rate and sleep tracking, 7-day battery, 5 ATM water resistance.',
  },
  'wave-mini-bluetooth-hoparlor': {
    name: 'Wave Mini Portable Bluetooth Speaker',
    description: '360° sound, IPX7 waterproof, 12 hours of playback.',
  },
  'volt-20000-mah-powerbank': {
    name: 'Volt 20,000 mAh Fast-Charging Power Bank',
    description: '65 W USB-C PD, charges three devices at once, digital display.',
  },
  'k87-mekanik-klavye': {
    name: 'K87 RGB Mechanical Keyboard (Turkish Q)',
    description: 'Hot-swap switches, RGB lighting, aluminium case, USB-C.',
  },
  'r5-robot-supurge': {
    name: 'R5 Laser-Navigation Robot Vacuum',
    description: 'LiDAR mapping, 4000 Pa suction, mop mode, app control.',
  },
};

const CATEGORIES_EN: Record<string, string> = {
  Kulaklık: 'Headphones',
  'Akıllı Saat': 'Smartwatches',
  Hoparlör: 'Speakers',
  Aksesuar: 'Accessories',
  Bilgisayar: 'Computers',
  Ev: 'Home',
};

export const productName = (lang: Lang, slug: string, name: string) => (lang === 'en' && PRODUCTS_EN[slug]?.name) || name;
export const productDescription = (lang: Lang, slug: string, description: string) =>
  (lang === 'en' && PRODUCTS_EN[slug]?.description) || description;
export const categoryName = (lang: Lang, category: string) => (lang === 'en' && CATEGORIES_EN[category]) || category;

export const copy = {
  tr: {
    switchLabel: 'Dil',
    bannerA: 'Bu bir ',
    bannerStrong: 'CashDiff demo mağazasıdır',
    bannerB: '. Gerçek ödeme alınmaz, ürün gönderilmez.',
    searchPlaceholder: 'Ürün, marka veya kategori ara',
    search: 'Ara',
    footerNote: 'CashDiff hackathon demosu için kurgusal bir mağaza. Markalar ve ürünler gerçek değildir.',
    footerPerks: ['Ücretsiz kargo', '14 gün kolay iade', 'Demo ödeme: kart bilgisi istenmez'],
    storeName: 'Demo Mağaza',

    categories: 'Kategoriler',
    allProducts: 'Tüm ürünler',
    kickerDrop: (off: number) => `Fiyatı düştü · %${off} indirim`,
    kickerDefault: 'Haftanın öne çıkan ürünü',
    heroTitle: 'Teknolojide haftanın fiyatları',
    heroNow: 'şimdi',
    heroCta: 'Ürünü incele',
    trust: [
      ['Ücretsiz kargo', 'Tüm siparişlerde'],
      ['Yarın kargoda', 'Stoktaki ürünler'],
      ['14 gün iade', 'Koşulsuz, ücretsiz'],
      ['Güvenli alışveriş', 'Demo ödeme'],
    ],
    weekly: 'Haftanın ürünleri',
    results: (q: string) => `“${q}” için sonuçlar`,
    count: (n: number) => `${n} ürün`,
    empty: 'Aradığınız ürün bulunamadı.',
    backToAll: 'Tüm ürünlere dön',
    soldOut: 'Tükendi',
    freeShipping: 'Kargo bedava',
    outOfStock: 'Stokta yok',
    off: (off: number) => `%${off} indirim`,

    products: 'Ürünler',
    inStock: 'Stokta · yarın kargoda',
    buy: 'Satın al (demo)',
    perks: ['Ücretsiz kargo, yarın kapında', '14 gün içinde ücretsiz iade', 'Demo ödeme: kart bilgisi istenmez'],
    description: 'Ürün açıklaması',
    brand: 'Marka',
    category: 'Kategori',
    sku: 'Ürün kodu',
    seller: 'Satıcı',

    orderPlaced: 'Siparişiniz alındı',
    orderReturned: 'Sipariş iade edildi',
    orderPlacedNote: 'Teşekkürler! Demo siparişi: ödeme alınmadı, ürün gönderilmeyecek.',
    protectInApp: 'CashDiff uygulamasında koru',
    orderReturnedNote: 'İade işlemi tamamlandı. Demo siparişi: ödeme alınmamıştı.',
    qty: '1 adet',
    orderNo: 'Sipariş no',
    date: 'Tarih',
    paid: 'Ödenen',
    continueShopping: 'Alışverişe devam et',
    dateLocale: 'tr-TR',

    adminSignIn: 'Yönetim girişi',
    password: 'Şifre',
    wrongPassword: 'Şifre yanlış.',
    signIn: 'Giriş',
  },
  en: {
    switchLabel: 'Language',
    bannerA: 'This is a ',
    bannerStrong: 'CashDiff demo store',
    bannerB: '. No real payment is taken and nothing is shipped.',
    searchPlaceholder: 'Search products or brands',
    search: 'Search',
    footerNote: 'A fictional store for the CashDiff hackathon demo. The brands and products are not real.',
    footerPerks: ['Free shipping', 'Easy 14-day returns', 'Demo checkout: no card details asked'],
    storeName: 'Demo Store',

    categories: 'Categories',
    allProducts: 'All products',
    kickerDrop: (off: number) => `Price dropped · ${off}% off`,
    kickerDefault: 'Featured this week',
    heroTitle: "This week's tech prices",
    heroNow: 'now',
    heroCta: 'View product',
    trust: [
      ['Free shipping', 'On every order'],
      ['Ships tomorrow', 'Items in stock'],
      ['14-day returns', 'Free, no questions'],
      ['Safe shopping', 'Demo checkout'],
    ],
    weekly: "This week's picks",
    results: (q: string) => `Results for “${q}”`,
    count: (n: number) => `${n} ${n === 1 ? 'product' : 'products'}`,
    empty: 'No products match your search.',
    backToAll: 'Back to all products',
    soldOut: 'Sold out',
    freeShipping: 'Free shipping',
    outOfStock: 'Out of stock',
    off: (off: number) => `${off}% off`,

    products: 'Products',
    inStock: 'In stock · ships tomorrow',
    buy: 'Buy (demo)',
    perks: ['Free shipping, at your door tomorrow', 'Free returns within 14 days', 'Demo checkout: no card details asked'],
    description: 'Description',
    brand: 'Brand',
    category: 'Category',
    sku: 'Product code',
    seller: 'Seller',

    orderPlaced: 'Order received',
    orderReturned: 'Order returned',
    orderPlacedNote: 'Thank you! Demo order: no payment was taken and nothing will be shipped.',
    protectInApp: 'Protect it in the CashDiff app',
    orderReturnedNote: 'The return is complete. Demo order: no payment was taken.',
    qty: 'Qty 1',
    orderNo: 'Order no',
    date: 'Date',
    paid: 'Paid',
    continueShopping: 'Continue shopping',
    dateLocale: 'en-GB',

    adminSignIn: 'Admin sign-in',
    password: 'Password',
    wrongPassword: 'Wrong password.',
    signIn: 'Sign in',
  },
} satisfies Record<Lang, unknown>;

export type Copy = (typeof copy)['tr'];
