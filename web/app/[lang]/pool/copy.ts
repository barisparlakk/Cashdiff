// Pool page copy in Turkish and English (same `lang` cookie as the rest of the site).
import type { Lang } from "../../i18n-copy";

export const poolCopy = {
  tr: {
    title: "Ödemeler bu havuzdan yapılır",
    lead: "Onaylanan fiyat farkları bu havuzdan test USDC olarak ödenir. Tüm hesaplar Solana devnet’te herkese açıktır.",
    // Hero sum
    limit: (pct: string) => `Koruma sınırı (rezerv × ${pct})`,
    promised: "Aktif korumaların tavanı",
    room: "Yeni korumalar için yer",
    roomCaption: (n: number, cap: string) => `Her biri en fazla ${cap}, yani ${n} yeni alışveriş daha korunabilir.`,
    roomFull: "Sınırda yeni bir koruma için yer kalmadı.",
    reserves: (usdc: string) => `Rezerv ${usdc}`,
    // Usage box
    usageTitle: "Sınırın ne kadarı dolu?",
    usageBody: (pct: string) =>
      `Havuz en fazla rezerv × ${pct} kadar koruma verir. Sınır dolunca yeni alışverişler korunmaz.`,
    usageOf: (used: string, limit: string) => `Aktif korumalara ayrılan: ${used} / ${limit}`,
    // Rules
    // Rate history (docs/INTERFACES.md §11)
    rateHistory: {
      title: "Kur geçmişi",
      lead: "Ajan 10 dakikada bir CoinGecko’dan USDC/TL kurunu okur ve Binance ile BtcTurk’le karşılaştırır. İkisi %2’den fazla ayrışmıyorsa ödemeler CoinGecko kuruyla yapılır; CoinGecko okunamazsa borsaların ortancası kullanılır. Kur %0,1’den fazla değişince ya da 30 dakikada bir havuza yazılır, tek seferde en fazla %5.",
      credit: "Kur verisi: CoinGecko",
      market: "Ajanın okuması",
      pool: (rate: string) => `Havuzdaki kur: ${rate}`,
      posted: "Havuza yazıldı",
      latest: (rate: string, when: string) => `Son okuma: ${rate} (${when}).`,
      range: (lo: string, hi: string) => `Son 7 günde en düşük ${lo}, en yüksek ${hi}.`,
      chartLabel: (lo: string, hi: string) => `Son 7 günün kur grafiği, en düşük ${lo}, en yüksek ${hi}.`,
      empty: "Henüz kur okuması yok.",
    },
    rulesTitle: "Kurallar",
    rules: {
      rate: { label: "Güncel kur", body: "Fiyat farkı bu kurla test USDC’ye çevrilir." },
      cap: { label: "Alışveriş başına tavan", body: "Bir alışverişe ödenebilecek en yüksek tutar." },
      duration: { label: "Koruma süresi", body: "Alışverişinizden sonra fiyatı bu süre boyunca izleriz." },
      gap: {
        label: "Düşüş en az bu kadar sürmeli",
        body: "Ödeme için düşük fiyatı en az bu kadar arayla iki kez görmemiz gerekir.",
      },
      grace: { label: "Ödeme için ek süre", body: "Koruma bittikten sonra ödeme bu süre içinde yapılabilir." },
      ratio: { label: "Koruma sınırı", body: "Aktif korumaların toplam tavanı rezervin bu oranını geçemez." },
    },
    gapDevnet: "Devnet’te test için kısaltıldı; normal onay aralığı 24 saattir.",
    ratePerUsdc: (tl: string) => `${tl} = 1 USDC`,
    rateLive: (change: string, age: string, updated: string) =>
      `Fark, ödeme anındaki kurla test USDC’ye çevrilir. Ajan kuru piyasadan günceller (tek seferde en fazla ${change}); ${age} güncellenmeyen kurla ödeme yapılmaz. Son güncelleme: ${updated}.`,
    // Numbers
    numbersTitle: "Sayılar",
    totalPolicies: "Toplam koruma",
    active: "Aktif",
    paid: "Ödenen",
    expired: "Süresi dolan",
    totalPaid: "Toplam ödeme",
    dropRate: "Ödeme yapılanların oranı",
    dropRateNone: "Henüz sonuçlanan koruma yok",
    dropRateNote: "Ödenen veya süresi dolan korumalar arasında. Fiyatı bizim düşürdüğümüz demo mağaza siparişlerini de içerir; gerçek mağazalardaki oranı göstermez.",
    // Policies table
    recentTitle: "Son korumalar",
    noPolicies: "Henüz koruma yok. İlk alışveriş korunduğunda burada görünür.",
    col: { date: "Alış", price: "Alış fiyatı", cap: "Tavan", status: "Durum", payout: "Ödeme", link: "Hesap" },
    status: { active: "Korunuyor", paid: "Ödendi", expired: "Süresi doldu" },
    explorer: "Explorer",
    // On-chain
    chainTitle: "Zincirde kontrol edin",
    chainBody: "Bu sayfadaki her sayı aşağıdaki hesaplardan okunur.",
    accounts: {
      program: "Program",
      pool: "Havuz hesabı",
      vault: "Kasa (USDC)",
      mint: "Test USDC",
      agent: "Fiyat ajanı",
    },
    error: "Devnet’e şu an ulaşılamıyor. Birkaç saniye sonra sayfayı yenileyin.",
    readAt: (time: string) => `Devnet’ten ${time} itibarıyla okundu.`,
  },
  en: {
    title: "Payouts come from this pool",
    lead: "Confirmed price differences are paid from this pool in test USDC. Every account is on Solana devnet, open for anyone to check.",
    limit: (pct: string) => `Protection limit (reserves × ${pct})`,
    promised: "Caps of active protections",
    room: "Room for new protections",
    roomCaption: (n: number, cap: string) =>
      `At up to ${cap} each, ${n} more ${n === 1 ? "purchase" : "purchases"} can be protected.`,
    roomFull: "No room for another protected purchase right now.",
    reserves: (usdc: string) => `Reserves ${usdc}`,
    usageTitle: "How much of the limit is used",
    usageBody: (pct: string) =>
      `The pool protects up to reserves × ${pct}. Once the limit is reached, new purchases aren’t protected.`,
    usageOf: (used: string, limit: string) => `Set aside for active protections: ${used} / ${limit}`,
    rateHistory: {
      title: "Rate history",
      lead: "Every 10 minutes the agent reads the USDC/TRY rate from CoinGecko and checks it against Binance and BtcTurk. If they agree within 2%, payouts use the CoinGecko rate; if CoinGecko can’t be read, the exchanges’ median is used. The rate is written to the pool when it moves more than 0.1%, or every 30 minutes, by at most 5% at a time.",
      credit: "Price data by CoinGecko",
      market: "Agent’s reading",
      pool: (rate: string) => `Pool rate: ${rate}`,
      posted: "Written to the pool",
      latest: (rate: string, when: string) => `Latest reading: ${rate} (${when}).`,
      range: (lo: string, hi: string) => `Last 7 days: low ${lo}, high ${hi}.`,
      chartLabel: (lo: string, hi: string) => `Rate over the last 7 days, low ${lo}, high ${hi}.`,
      empty: "No rate readings yet.",
    },
    rulesTitle: "The rules",
    rules: {
      rate: { label: "Live rate", body: "Price differences are converted to test USDC at this rate." },
      cap: { label: "Cap per purchase", body: "The most that can be paid out on a single purchase." },
      duration: { label: "Protection period", body: "How long we watch the price after you buy." },
      gap: {
        label: "Minimum duration of a price drop",
        body: "We need to see the lower price twice, at least this far apart, before paying.",
      },
      grace: { label: "Grace period for payouts", body: "A payout can still be made this long after protection ends." },
      ratio: { label: "Protection limit", body: "The caps of active protections can’t add up to more than this share of reserves." },
    },
    gapDevnet: "Shortened on devnet for testing; the standard interval is 24 hours.",
    ratePerUsdc: (tl: string) => `${tl} = 1 USDC`,
    rateLive: (change: string, age: string, updated: string) =>
      `Differences are converted to test USDC at the rate when the payout is made. The agent updates it from the market (at most ${change} at a time); no payout uses a rate older than ${age}. Last updated ${updated}.`,
    numbersTitle: "By the numbers",
    totalPolicies: "Protections so far",
    active: "Active",
    paid: "Paid out",
    expired: "Expired",
    totalPaid: "Total paid",
    dropRate: "Share paid out",
    dropRateNone: "No protection has ended yet",
    dropRateNote: "Among protections that were paid or expired. Includes demo-store orders, where we lower the price ourselves, so it isn’t a real-world rate.",
    recentTitle: "Recent protections",
    noPolicies: "No protections yet. The first protected purchase shows up here.",
    col: { date: "Bought", price: "Price paid", cap: "Cap", status: "Status", payout: "Payout", link: "Account" },
    status: { active: "Protected", paid: "Paid out", expired: "Expired" },
    explorer: "Explorer",
    chainTitle: "Check it on-chain",
    chainBody: "Every number on this page is read from these accounts.",
    accounts: {
      program: "Program",
      pool: "Pool account",
      vault: "Vault (USDC)",
      mint: "Test USDC",
      agent: "Price agent",
    },
    error: "Can’t reach devnet right now. Reload the page in a few seconds.",
    readAt: (time: string) => `Read from devnet at ${time}.`,
  },
};

export type PoolCopy = (typeof poolCopy)[Lang];
