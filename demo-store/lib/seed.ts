// The demo catalog. Fictional brands; prices in kuruş.
// The headphones match the example in docs/PRODUCT.md (2,400 TL, drops to 2,150 TL).

export type SeedProduct = {
  slug: string;
  name: string;
  brand: string;
  category: string;
  emoji: string;
  description: string;
  price: number;
};

export const SEED_PRODUCTS: SeedProduct[] = [
  {
    slug: 'aurora-anc-kablosuz-kulaklik',
    name: 'Aurora ANC Kablosuz Kulak Üstü Kulaklık',
    brand: 'Aurora',
    category: 'Kulaklık',
    emoji: '🎧',
    description: 'Aktif gürültü engelleme, 40 saat pil ömrü, hızlı şarj ve katlanabilir tasarım.',
    price: 240000,
  },
  {
    slug: 'pulse-2-akilli-saat',
    name: 'Pulse 2 Akıllı Saat 44 mm',
    brand: 'Pulse',
    category: 'Akıllı Saat',
    emoji: '⌚',
    description: 'AMOLED ekran, nabız ve uyku takibi, 7 gün pil, 5 ATM suya dayanıklılık.',
    price: 349900,
  },
  {
    slug: 'wave-mini-bluetooth-hoparlor',
    name: 'Wave Mini Taşınabilir Bluetooth Hoparlör',
    brand: 'Wave',
    category: 'Hoparlör',
    emoji: '🔊',
    description: '360° ses, IPX7 suya dayanıklılık, 12 saat çalma süresi.',
    price: 129900,
  },
  {
    slug: 'volt-20000-mah-powerbank',
    name: 'Volt 20.000 mAh Hızlı Şarj Powerbank',
    brand: 'Volt',
    category: 'Aksesuar',
    emoji: '🔋',
    description: '65 W USB-C PD, aynı anda üç cihaz şarjı, dijital gösterge.',
    price: 89900,
  },
  {
    slug: 'k87-mekanik-klavye',
    name: 'K87 RGB Mekanik Klavye (Türkçe Q)',
    brand: 'Keyon',
    category: 'Bilgisayar',
    emoji: '⌨️',
    description: 'Hot-swap anahtarlar, RGB aydınlatma, alüminyum kasa, USB-C.',
    price: 174900,
  },
  {
    slug: 'r5-robot-supurge',
    name: 'R5 Lazer Navigasyonlu Robot Süpürge',
    brand: 'Robix',
    category: 'Ev',
    emoji: '🤖',
    description: 'LiDAR haritalama, 4000 Pa emiş gücü, paspas modu, uygulama kontrolü.',
    price: 899900,
  },
];
