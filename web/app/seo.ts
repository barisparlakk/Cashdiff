// Page titles, descriptions, canonicals and hreflang links for search and link previews, in
// Turkish and English (docs/PRODUCT.md, "SEO"). Crawlers send no cookie or Accept-Language, so
// Turkish keeps the short URLs and English lives under /en.
import type { Metadata } from "next";
import type { Lang } from "./i18n-copy";

/** Absolute base for link-preview URLs. Vercel sets VERCEL_PROJECT_PRODUCTION_URL. */
export const SITE_URL = process.env.VERCEL_PROJECT_PRODUCTION_URL
  ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
  : "http://localhost:3000";

const pages = {
  tr: {
    home: {
      title: "CashDiff – Alışveriş sonrası fiyat koruması",
      description:
        "CashDiff, koruma başladıktan sonraki 30 gün içinde onaylanan ilk fiyat düşüşünde farkı Solana devnet’te en fazla 5 test USDC olarak öder.",
    },
    start: {
      title: "Başlangıç rehberi — CashDiff",
      description: "Demo mağazada sipariş verin. Seeker ve Android uygulaması, web paneli ve masaüstü Chrome eklentisi için kurulum adımlarını izleyin.",
    },
    "how-it-works": {
      title: "Nasıl çalışır? — CashDiff",
      description: "30 günlük fiyat takibini, 24 saat kuralını ve ilk onaylanan fiyat düşüşünde ödemenin nasıl hesaplandığını inceleyin.",
    },
    faq: {
      title: "Sık sorulan sorular — CashDiff",
      description: "Desteklenen mağazalar, cüzdanlar ve test USDC ödemeleri hakkında bilgi alın. Sorularınızı CashDiff’e iletin.",
    },
    about: {
      title: "CashDiff hakkında",
      description: "CashDiff’in Solana ve Seeker altyapısı, planlanan mağaza komisyon modeli ve pilot uygulama olanakları hakkında bilgi alın.",
    },
    stores: {
      title: "Mağazalar için fiyat koruması pilotu — CashDiff",
      description: "Fiyat düşüşü sonrası iade ve yeniden satın alma süreçlerini birlikte inceleyelim. Örnek siparişte kısmi iadenin fiyat farkını nasıl değiştirdiğini görün.",
    },
    app: {
      title: "Web paneli — CashDiff",
      description: "Koruma altındaki alışverişlerinizi, fiyat grafiklerini ve tahmini ödemelerinizi inceleyin.",
    },
    pool: {
      title: "Havuz — CashDiff",
      description:
        "Havuz rezervini, koruma sınırını, kuralları ve son koruma kayıtlarını Solana devnet’ten canlı olarak takip edin.",
    },
    terms: {
      title: "Kullanım koşulları — CashDiff",
      description: "CashDiff’i kullanırken geçerli kurallar: test aşaması, ödemeler, sınırlar ve sorumluluk.",
    },
    privacy: {
      title: "Gizlilik ve KVKK aydınlatma metni — CashDiff",
      description: "CashDiff’in hangi verileri neden ve ne kadar süreyle sakladığını, haklarınızı ve bize nasıl ulaşabileceğinizi öğrenin.",
    },
  },
  en: {
    home: {
      title: "CashDiff – Price protection after purchase",
      description:
        "CashDiff tracks prices for 30 days from activation and pays the difference on the first confirmed drop, up to 5 test USDC per purchase on Solana devnet.",
    },
    start: {
      title: "Get started — CashDiff",
      description: "Place a demo order or follow the setup guides for Seeker and Android, the web dashboard and the desktop Chrome extension.",
    },
    "how-it-works": {
      title: "How it works — CashDiff",
      description: "Learn how CashDiff tracks prices for 30 days, applies the 24-hour rule and calculates the payout for the first confirmed price drop.",
    },
    faq: {
      title: "Frequently asked questions — CashDiff",
      description: "Find answers about supported stores, wallets and test USDC payouts, or send CashDiff a question.",
    },
    about: {
      title: "About CashDiff",
      description: "Learn about CashDiff’s Solana and Seeker integration, the proposed store commission model and opportunities for a pilot.",
    },
    stores: {
      title: "Price protection pilot for stores — CashDiff",
      description: "Explore how returns could affect a price adjustment on a sample order. Tell us how your team handles returns and repeat purchases after a price drop.",
    },
    app: {
      title: "Web dashboard — CashDiff",
      description: "Your protected purchases, with price charts and estimated payouts.",
    },
    pool: {
      title: "Pool — CashDiff",
      description:
        "View the pool’s reserves, protection limit, rules and recent protected purchases live on Solana devnet.",
    },
    terms: {
      title: "Terms of use — CashDiff",
      description: "The rules for using CashDiff: the test phase, payouts, limits and liability.",
    },
    privacy: {
      title: "Privacy notice — CashDiff",
      description: "What data CashDiff keeps, why and for how long, your rights, and how to reach us.",
    },
  },
};

export const keywords =
  "fiyat farkı iadesi, fiyat düştü iade, indirim koruma, fiyat koruma, fiyat takip, Hepsiburada fiyat farkı, Trendyol fiyat farkı";

// The preview image app/opengraph-image.jpg, named explicitly: a page's own
// openGraph settings would otherwise drop the image the root adds.
const PREVIEW_IMAGE = {
  url: "/opengraph-image.jpg",
  type: "image/jpeg",
  width: 1200,
  height: 630,
};

const PREVIEW_ALT: Record<Lang, string> = {
  tr: "CashDiff: fiyat düşerse, farkı cebine.",
  en: "CashDiff: price dropped? Get the diff.",
};

export type PageKey = keyof (typeof pages)["tr"];

export const PAGE_KEYS = Object.keys(pages.tr) as PageKey[];

/** Canonical path for a page: Turkish keeps the short URL, English lives under /en. */
export function pagePath(page: PageKey, lang: Lang): string {
  if (lang === "en") return page === "home" ? "/en" : `/en/${page}`;
  return page === "home" ? "/" : `/${page}`;
}

/** Language alternates for hreflang; x-default points to English for other visitors. */
export function pageLanguages(page: PageKey): { tr: string; en: string; "x-default": string } {
  const en = pagePath(page, "en");
  return { tr: pagePath(page, "tr"), en, "x-default": en };
}

/** Document title for one page in the given language (also used on client language switches). */
export function pageTitle(page: PageKey, lang: Lang): string {
  return pages[lang][page].title;
}

/** Title, description and link-preview text for one page. */
export function pageMetadata(page: PageKey, lang: Lang): Metadata {
  const { title, description } = pages[lang][page];
  const path = pagePath(page, lang);
  return {
    title,
    description,
    alternates: { canonical: path, languages: pageLanguages(page) },
    openGraph: {
      title,
      description,
      url: path,
      siteName: "CashDiff",
      locale: lang === "tr" ? "tr_TR" : "en_GB",
      type: "website",
      images: [{ ...PREVIEW_IMAGE, alt: PREVIEW_ALT[lang] }],
    },
    twitter: { card: "summary_large_image", title, description, images: [PREVIEW_IMAGE.url] },
  };
}
