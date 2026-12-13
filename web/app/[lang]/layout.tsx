import type { Metadata, Viewport } from "next";
import { Outfit } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import { getLang, langParams, type LangParams } from "../i18n";
import { keywords, pageMetadata, SITE_URL } from "../seo";
import "../globals.css";
import "../blocks.css";

// Brand font for the wordmark, headings and the dashboard (docs/PRODUCT.md, "Brand").
const outfit = Outfit({
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-outfit",
  display: "swap",
});

// Built once per language at deploy time; any other first segment is a 404.
export const generateStaticParams = langParams;
export const dynamicParams = false;

export async function generateMetadata(props: LangParams): Promise<Metadata> {
  return {
    metadataBase: new URL(SITE_URL),
    keywords,
    ...pageMetadata("home", await getLang(props)),
  };
}

// Browser UI colour: brand navy in dark mode, white in light mode.
export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#0b1f3a" },
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
  ],
};

export default async function RootLayout({
  children,
  params,
}: Readonly<{ children: React.ReactNode } & LangParams>) {
  // Screen readers pick their voice from this, so it follows the visitor's language.
  const lang = await getLang({ params });
  return (
    <html lang={lang} className={outfit.variable}>
      <body>
        {children}
        <Analytics />
      </body>
    </html>
  );
}
