// Page titles and descriptions for search and link previews, in Turkish and English
// (docs/PRODUCT.md, "SEO"). Crawlers send no cookie, so they get Turkish, the default.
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
        "CashDiff, alışverişinizden sonraki 30 gün içinde onaylanan ilk fiyat düşüşünde farkı Solana devnet’te en fazla 5 test USDC olarak öder.",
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
      description: "Desteklenen mağazalar, cüzdanlar ve test USDC ödemeleri hakkında bilgi alın. Sorularınızı CashDiff ekibine iletin.",
    },
    about: {
      title: "CashDiff hakkında",
      description: "CashDiff ekibi, Solana ve Seeker altyapısı, planlanan komisyon modeli ve mağazalara yönelik pilot uygulama hakkında bilgi alın.",
    },
    app: {
      title: "Panel — CashDiff",
      description: "Korunan alışverişlerin, fiyat grafikleri ve tahmini ödemelerin.",
    },
    pool: {
      title: "Havuz — CashDiff",
      description:
        "Ödemelerin yapıldığı havuz: rezerv, koruma sınırı, kurallar ve son korumalar, canlı olarak Solana devnet’ten.",
    },
    terms: {
      title: "Kullanım koşulları — CashDiff",
      description: "CashDiff’i kullanırken geçerli kurallar: test aşaması, ödemeler, sınırlar ve sorumluluk.",
    },
    privacy: {
      title: "Gizlilik ve KVKK aydınlatma metni — CashDiff",
      description: "CashDiff hangi verileri, neden ve ne kadar süre tutar; hakların ve bize nasıl ulaşacağın.",
    },
  },
  en: {
    home: {
      title: "CashDiff – Price protection after purchase",
      description:
        "CashDiff tracks prices for 30 days and pays the difference on the first confirmed drop, up to 5 test USDC per purchase on Solana devnet.",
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
      description: "Find answers about supported stores, wallets and test USDC payouts, or send the CashDiff team a question.",
    },
    about: {
      title: "About CashDiff",
      description: "Learn about the CashDiff team, Solana and Seeker integration, the proposed store commission model and opportunities for a pilot.",
    },
    app: {
      title: "Dashboard — CashDiff",
      description: "Your protected purchases, with price charts and estimated payouts.",
    },
    pool: {
      title: "Pool — CashDiff",
      description:
        "The pool payouts come from: reserves, the protection limit, the rules and recent protections, live from Solana devnet.",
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

// The preview image from app/opengraph-image.tsx, named explicitly: a page's own
// openGraph settings would otherwise drop the image the root adds.
const PREVIEW_IMAGE = {
  url: "/opengraph-image",
  width: 1200,
  height: 630,
  alt: "CashDiff: fiyat düşerse, farkı cebine.",
};

export type PageKey = keyof (typeof pages)["tr"];

/** Document title for one page in the given language (also used on client language switches). */
export function pageTitle(page: PageKey, lang: Lang): string {
  return pages[lang][page].title;
}

/** Title, description and link-preview text for one page. */
export function pageMetadata(page: PageKey, lang: Lang): Metadata {
  const { title, description } = pages[lang][page];
  const path = page === "home" ? "/" : `/${page}`;
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      title,
      description,
      url: path,
      siteName: "CashDiff",
      locale: lang === "tr" ? "tr_TR" : "en_GB",
      type: "website",
      images: [PREVIEW_IMAGE],
    },
    twitter: { card: "summary_large_image", title, description, images: [PREVIEW_IMAGE.url] },
  };
}
