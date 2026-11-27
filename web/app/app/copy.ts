// Dashboard copy in Turkish and English. Same language choice as the landing page
// (the `lang` cookie, see ../i18n-copy.ts).
import type { Lang } from "../i18n-copy";

// "confirming" is shown, not stored: an active policy whose lower price the agent is confirming.
export type Status = "pending" | "rejected" | "active" | "confirming" | "paid" | "expired" | "cancelled";
export type Reason =
  | "price_mismatch"
  | "exposure_limit"
  | "fetch_failed"
  | "not_a_product_page"
  | "already_protected"
  | "internal_error";

// Tagged for the demo store's mock affiliate network (demo-store/proxy.ts): a purchase after
// this explicit click earns CashDiff its commission, which goes to the pool.
export const DEMO_STORE_URL = "https://demo.cashdiff.com/?aff=cashdiff";

export const dashCopy = {
  tr: {
    switchLabel: "Dil",
    // Hero: the sum
    heroSignedOut: "Fiyat düşerse, farkı cebine.",
    heroSignedIn: "Fiyat farkın",
    example: "Örnek: 30 gün içinde fiyatı düşen bir kulaklık.",
    across: (n: number) => (n === 1 ? "1 korunan alışverişte" : `${n} korunan alışverişte`),
    paid: "Ödediğin",
    lowest: "En düşük fiyat",
    diff: "Fark",
    estimate: (usdc: string) => `≈ ${usdc} tahmini ödeme`,
    // Sign in
    signInTitle: "Alışverişlerini gör",
    signInBody: "Eklentide kullandığın e-postayı yaz, sana bir giriş kodu gönderelim.",
    emailLabel: "E-posta",
    emailPlaceholder: "sen@ornek.com",
    codeLabel: "Giriş kodu",
    codePlaceholder: "E-postadaki kod…",
    sendCode: "Kod gönder",
    sending: "Gönderiliyor…",
    signingIn: "Giriş yapılıyor…",
    signIn: "Giriş yap",
    codeSent: (email: string) => `${email} adresine bir kod gönderdik.`,
    otherEmail: "Başka bir e-posta kullan",
    codeWrong: "Kod yanlış ya da süresi dolmuş. Yeni bir kod iste.",
    tooSoon: "Çok sık kod istedin. Biraz bekleyip tekrar dene.",
    tooManyTries: "Çok fazla deneme yaptın. Biraz bekleyip tekrar dene.",
    sendFailed: "Kod gönderilemedi. Tekrar dene.",
    signInFailed: "Giriş yapılamadı. Tekrar dene.",
    saveWalletFailed: "Cüzdan kaydedilemedi. Tekrar dene.",
    walletLabels: {
      "no-wallet": "Cüzdan seç",
      "has-wallet": "Bağlan",
      connecting: "Bağlanıyor…",
      "copy-address": "Adresi kopyala",
      copied: "Kopyalandı",
      "change-wallet": "Cüzdanı değiştir",
      disconnect: "Bağlantıyı kes",
    },
    signOut: "Çıkış yap",
    // Wallet
    walletTitle: "Ödeme cüzdanı",
    connectBody: "Ödemeler cüzdanına USDC olarak gelir. Phantom veya Solflare’i devnet’te bağla.",
    // Two equal ways to get a payout wallet (with Pollar configured, INTERFACES §13)
    connectChoose: "Ödemeler cüzdanına USDC olarak gelir. İki yoldan birini seç:",
    choiceHaveTitle: "Cüzdanın var",
    choiceHaveBody: "Phantom veya Solflare’i devnet’te bağla.",
    choiceNewTitle: "Cüzdanın yok",
    choiceNewBody: "Google veya e-postanla giriş yap, Solana cüzdanın hemen açılsın. Kurulum yok.",
    kindAdapter: (name: string) => `Bağlı cüzdan: ${name}`,
    kindPollar: "Google veya e-postayla açılan cüzdan (Pollar)",
    testUsdc: "Test USDC",
    // A purchase is paid to the wallet saved when it was protected; changing it only affects new ones.
    payoutDifferent:
      "Yeni alışverişlerin ödemesi şu an başka bir cüzdana gidiyor. Korunan alışverişlerin ödemesi ise aldığın sırada kayıtlı olan cüzdana gider.",
    payoutMissing: "Ödeme cüzdanı kaydetmeden alışverişlerin korunmaz.",
    payoutSwitch: "Yeni alışverişlerde kullan",
    payoutSave: "Bu cüzdanı kaydet",
    payoutSavedNow: "Kaydedildi. Bundan sonraki alışverişlerin ödemesi bu cüzdana gelir.",
    payoutSaved: (addr: string) => `Kayıtlı cüzdan: ${addr}`,
    // Pollar wallet (INTERFACES §13)
    pollarCreate: "Google veya e-postayla aç",
    pollarCreating: "Cüzdanın hazırlanıyor…",
    pollarFailed: "Cüzdanın açılamadı.",
    pollarRetry: "Tekrar dene",
    pollarSource: "Google veya e-postayla açtığın Pollar cüzdanı. Phantom gerekmez.",
    pollarSend: "USDC gönder",
    pollarSignOut: "Pollar’dan çık",
    pollarCashout: "Banka hesabına TL olarak çekme yakında.",
    balancesError: "Bakiyeler yüklenemedi.",
    // List
    purchases: "Alışverişlerin",
    loading: "Yükleniyor…",
    loadError: "Alışverişler yüklenemedi. Sayfa 30 saniyede bir tekrar dener.",
    noSupabase: "Bu sitede Supabase ayarlı değil.",
    emptyTitle: "Henüz korunan alışverişin yok.",
    emptyBody:
      "CashDiff eklentisi açıkken demo mağazadan bir şey al. Alışverişin birkaç dakika içinde burada görünür.",
    openDemo: "Demo mağazayı aç",
    bought: "Alış",
    ends: "Bitiş",
    today: "Bugün",
    cap: (usdc: string) => `Tavan ${usdc}`,
    policyLink: "Hesap",
    txLink: "İşlem",
    payoutLink: "Ödeme",
    noReadings: "Henüz fiyat okuması yok. İlk okuma kısa süre içinde burada görünür.",
    // Drop progress and payouts
    dropSeen: (price: string, seen: string, due: string) =>
      `Daha düşük bir fiyat gördük: ${price} (${seen}). Fiyat düşük kalırsa ödeme zamanı: ${due}.`,
    dropSeenNoGap: (price: string, seen: string) =>
      `Daha düşük bir fiyat gördük: ${price} (${seen}). Fiyat düşük kalırsa ödeme yapılır.`,
    dropHeld: "Düşüş sürdü, ödeme yapılıyor…",
    paidOut: (usdc: string) => `${usdc} ödendi`,
    payoutsTitle: "Ödemelerin",
    payoutAnnounce: (name: string, usdc: string) => `${name} için ${usdc} ödendi.`,
    chartLabel: (paid: string, low: string) => `Ödediğin ${paid}, en düşük fiyat ${low}`,
    store: (s: string) =>
      ({ demo: "Demo mağaza", vatan: "Vatan", mediamarkt: "MediaMarkt" })[s] ?? s,
    status: {
      pending: "Fiyat kontrol ediliyor",
      rejected: "Korunmadı",
      active: "Korunuyor",
      confirming: "Düşüş doğrulanıyor",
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
      internal_error: "Bizim tarafta bir sorun oldu. Tekrar dene.",
    } satisfies Record<Reason, string>,
  },
  en: {
    switchLabel: "Language",
    heroSignedOut: "Price dropped? Get the diff.",
    heroSignedIn: "Your diff",
    example: "Example: headphones that got cheaper within 30 days.",
    across: (n: number) => (n === 1 ? "across 1 protected purchase" : `across ${n} protected purchases`),
    paid: "You paid",
    lowest: "Lowest price",
    diff: "Difference",
    estimate: (usdc: string) => `≈ ${usdc} estimated payout`,
    signInTitle: "See your purchases",
    signInBody: "Enter the email you use in the extension and we’ll send you a sign-in code.",
    emailLabel: "Email",
    emailPlaceholder: "you@example.com",
    codeLabel: "Sign-in code",
    codePlaceholder: "Code from the email…",
    sendCode: "Send code",
    sending: "Sending…",
    signingIn: "Signing in…",
    signIn: "Sign in",
    codeSent: (email: string) => `We sent a code to ${email}.`,
    otherEmail: "Use a different email",
    codeWrong: "That code is wrong or has expired. Ask for a new one.",
    tooSoon: "Too many codes requested. Wait a moment and try again.",
    tooManyTries: "Too many attempts. Wait a moment and try again.",
    sendFailed: "Couldn’t send the code. Try again.",
    signInFailed: "Couldn’t sign you in. Try again.",
    saveWalletFailed: "Couldn’t save your wallet. Try again.",
    walletLabels: {
      "no-wallet": "Select wallet",
      "has-wallet": "Connect",
      connecting: "Connecting…",
      "copy-address": "Copy address",
      copied: "Copied",
      "change-wallet": "Change wallet",
      disconnect: "Disconnect",
    },
    signOut: "Sign out",
    walletTitle: "Payout wallet",
    connectBody: "Payouts arrive in your wallet as USDC. Connect Phantom or Solflare on devnet.",
    connectChoose: "Payouts arrive in your wallet as USDC. Pick one of two ways:",
    choiceHaveTitle: "You have a wallet",
    choiceHaveBody: "Connect Phantom or Solflare on devnet.",
    choiceNewTitle: "You don’t have one",
    choiceNewBody: "Sign in with Google or email and get a Solana wallet right away. Nothing to install.",
    kindAdapter: (name: string) => `Connected: ${name}`,
    kindPollar: "Wallet opened with Google or email (Pollar)",
    testUsdc: "Test USDC",
    payoutDifferent:
      "Payouts for new purchases go to another wallet right now. Purchases already protected are paid to the wallet saved when you bought.",
    payoutMissing: "Purchases aren’t protected until you save a payout wallet.",
    payoutSwitch: "Use for new purchases",
    payoutSave: "Save this wallet",
    payoutSavedNow: "Saved. Purchases from now on are paid to this wallet.",
    payoutSaved: (addr: string) => `Saved wallet: ${addr}`,
    // Pollar wallet (INTERFACES §13)
    pollarCreate: "Open one with Google or email",
    pollarCreating: "Setting up your wallet…",
    pollarFailed: "Couldn’t create your wallet.",
    pollarRetry: "Try again",
    pollarSource: "A Pollar wallet you opened with Google or email. No Phantom needed.",
    pollarSend: "Send USDC",
    pollarSignOut: "Sign out of Pollar",
    pollarCashout: "Cash-out to a Turkish bank account is coming soon.",
    balancesError: "Couldn’t load balances.",
    purchases: "Your purchases",
    loading: "Loading…",
    loadError: "Couldn’t load your purchases. The page retries every 30 seconds.",
    noSupabase: "Supabase isn’t configured for this site.",
    emptyTitle: "No protected purchases yet.",
    emptyBody:
      "Buy something from the demo store with the CashDiff extension on. It shows up here within a few minutes.",
    openDemo: "Open the demo store",
    bought: "Bought",
    ends: "Ends",
    today: "Today",
    cap: (usdc: string) => `Cap ${usdc}`,
    policyLink: "Account",
    txLink: "Transaction",
    payoutLink: "Payout",
    noReadings: "No price readings yet. The first one will show up here shortly.",
    dropSeen: (price: string, seen: string, due: string) =>
      `We saw a lower price: ${price} (${seen}). If it stays low, you’re paid at ${due}.`,
    dropSeenNoGap: (price: string, seen: string) =>
      `We saw a lower price: ${price} (${seen}). If it stays low, you’ll be paid.`,
    dropHeld: "The drop held. Paying out…",
    paidOut: (usdc: string) => `${usdc} paid`,
    payoutsTitle: "Your payouts",
    payoutAnnounce: (name: string, usdc: string) => `${usdc} paid for ${name}.`,
    chartLabel: (paid: string, low: string) => `You paid ${paid}, lowest price ${low}`,
    store: (s: string) =>
      ({ demo: "Demo store", vatan: "Vatan", mediamarkt: "MediaMarkt" })[s] ?? s,
    status: {
      pending: "Checking price",
      rejected: "Not protected",
      active: "Protected",
      confirming: "Confirming drop",
      paid: "Paid out",
      expired: "Expired",
      cancelled: "Cancelled",
    } satisfies Record<Status, string>,
    reason: {
      price_mismatch: "The price we saw didn’t match your order.",
      exposure_limit: "The pool is full right now. Try again later.",
      fetch_failed: "We couldn’t read the product page.",
      not_a_product_page: "That page isn’t a product page.",
      already_protected: "This order is already protected.",
      internal_error: "Something went wrong on our side. Try again.",
    } satisfies Record<Reason, string>,
  },
};

export type DashCopy = (typeof dashCopy)[Lang];
