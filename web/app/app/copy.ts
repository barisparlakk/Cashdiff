// Dashboard copy in Turkish and English. Same language choice as the landing page
// (the `lang` cookie, see ../i18n-copy.ts).
import type { Lang } from "../i18n-copy";

export type Status = "pending" | "rejected" | "active" | "paid" | "expired" | "cancelled";
export type Reason =
  | "price_mismatch"
  | "exposure_limit"
  | "fetch_failed"
  | "not_a_product_page"
  | "already_protected"
  | "internal_error";

export const locale: Record<Lang, string> = { tr: "tr-TR", en: "en-GB" };

export const dashCopy = {
  tr: {
    title: "Panel",
    switchLabel: "Dil",
    connectTitle: "Cüzdanını bağla",
    connectBody: "Ödemeleri almak için Phantom veya Solflare'i (devnet'te) bağla.",
    wallet: "Cüzdan",
    balancesError: "Bakiyeler yüklenemedi:",
    notConfigured: "ayarlı değil",
    testUsdc: "Test USDC",
    purchases: "Korunan alışverişler",
    signInBody: "Eklentide kullandığın e-postayla giriş yap, alışverişlerini burada gör.",
    emailLabel: "E-posta",
    emailPlaceholder: "sen@ornek.com",
    codeLabel: "E-postadaki kod",
    sendCode: "Kod gönder",
    signIn: "Giriş yap",
    otherEmail: "Başka bir e-posta kullan",
    codeSent: "Kodu e-postana gönderdik.",
    signOut: "Çıkış",
    loading: "Yükleniyor…",
    loadError: "Alışverişler yüklenemedi:",
    noSupabase: "Bu sitede Supabase ayarlı değil.",
    empty:
      "Henüz korunan bir alışverişin yok. CashDiff eklentisi açıkken desteklenen bir mağazadan alışveriş yap, burada görünsün.",
    payoutDifferent: "Ödemeler bağlı cüzdandan farklı bir cüzdana gidiyor.",
    payoutMissing: "Henüz bir ödeme cüzdanı kaydedilmedi.",
    payoutHere: "Ödemeyi bu cüzdana al",
    payoutConnect: "Ödeme almak için cüzdanını bağla.",
    bought: (date: string, price: string) => `Alış: ${date}, ${price}`,
    until: (date: string) => `Koruma bitişi: ${date}`,
    upTo: (usdc: string) => `Tavan: ${usdc}`,
    policyLink: "Explorer'da poliçe",
    txLink: "Oluşturma işlemi",
    status: {
      pending: "Fiyat kontrol ediliyor",
      rejected: "Korunmadı",
      active: "Korunuyor",
      paid: "Ödendi",
      expired: "Süresi doldu",
      cancelled: "İptal edildi",
    } satisfies Record<Status, string>,
    reason: {
      price_mismatch: "Gördüğümüz fiyat siparişinle uyuşmadı.",
      exposure_limit: "Havuz şu an dolu. Daha sonra tekrar dene.",
      fetch_failed: "Ürün sayfasını okuyamadık.",
      not_a_product_page: "Bu sayfa bir ürün sayfası değil.",
      already_protected: "Bu sipariş zaten korunuyor.",
      internal_error: "Bizim tarafta bir sorun oldu.",
    } satisfies Record<Reason, string>,
    chart: {
      empty: "Henüz fiyat okuması yok. Fiyatları her gün kontrol ediyoruz.",
      now: "Şimdi",
      paid: "Ödenen",
      lowest: "En düşük",
      noDrop: "Henüz düşüş yok",
      aria: (now: string, paid: string, low: string) =>
        `Şimdiki fiyat ${now}, ödenen ${paid}, en düşük ${low}`,
    },
  },
  en: {
    title: "Dashboard",
    switchLabel: "Language",
    connectTitle: "Connect your wallet",
    connectBody: "Connect Phantom or Solflare (on devnet) to receive payouts.",
    wallet: "Wallet",
    balancesError: "Couldn't load balances:",
    notConfigured: "not configured",
    testUsdc: "Test USDC",
    purchases: "Protected purchases",
    signInBody: "Sign in with the email you use in the extension to see your purchases.",
    emailLabel: "Email",
    emailPlaceholder: "you@example.com",
    codeLabel: "Code from your email",
    sendCode: "Email me a code",
    signIn: "Sign in",
    otherEmail: "Use a different email",
    codeSent: "We sent a code to your email.",
    signOut: "Sign out",
    loading: "Loading…",
    loadError: "Couldn't load your purchases:",
    noSupabase: "Supabase isn't configured for this site.",
    empty:
      "Nothing protected yet. Shop at a supported store with the CashDiff extension on, and it shows up here.",
    payoutDifferent: "Payouts go to a different wallet than the one connected.",
    payoutMissing: "No payout wallet saved yet.",
    payoutHere: "Pay out to this wallet",
    payoutConnect: "Connect your wallet to receive payouts.",
    bought: (date: string, price: string) => `Bought ${date} for ${price}`,
    until: (date: string) => `Protected until ${date}`,
    upTo: (usdc: string) => `Up to ${usdc}`,
    policyLink: "Policy on Explorer",
    txLink: "Creation tx",
    status: {
      pending: "Checking price",
      rejected: "Not protected",
      active: "Protected",
      paid: "Paid out",
      expired: "Expired",
      cancelled: "Cancelled",
    } satisfies Record<Status, string>,
    reason: {
      price_mismatch: "The price we saw didn't match your order.",
      exposure_limit: "The pool is full right now. Try again later.",
      fetch_failed: "We couldn't read the product page.",
      not_a_product_page: "That page isn't a product page.",
      already_protected: "This order is already protected.",
      internal_error: "Something went wrong on our side.",
    } satisfies Record<Reason, string>,
    chart: {
      empty: "No price readings yet. We check prices daily.",
      now: "Now",
      paid: "Paid",
      lowest: "Lowest",
      noDrop: "No drop yet",
      aria: (now: string, paid: string, low: string) =>
        `Price now ${now}, paid ${paid}, lowest ${low}`,
    },
  },
};

export type DashCopy = (typeof dashCopy)[Lang];
