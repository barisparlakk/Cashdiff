import type { Metadata, Viewport } from "next";
import { Analytics } from "@vercel/analytics/next";
import { fontVariables } from "../fonts";
import { getLang, langParams, type LangParams } from "../i18n";
import { keywords, pageMetadata, SITE_URL } from "../seo";
import "../styles/base.css";

// Built once per language at deploy time; any other first segment is a 404.
export const generateStaticParams = langParams;
export const dynamicParams = false;

export async function generateMetadata(props: LangParams): Promise<Metadata> {
  const lang = await getLang(props);
  return {
    metadataBase: new URL(SITE_URL),
    ...(lang === "tr" ? { keywords } : {}),
    ...pageMetadata("home", lang),
  };
}

// The site is light only.
export const viewport: Viewport = {
  themeColor: "#ffffff",
  colorScheme: "light",
};

export default async function RootLayout({
  children,
  params,
}: Readonly<{ children: React.ReactNode } & LangParams>) {
  // Screen readers pick their voice from this, so it follows the visitor's language.
  const lang = await getLang({ params });
  return (
    <html lang={lang} className={fontVariables} data-scroll-behavior="smooth">
      <body>
        {children}
        <Analytics />
      </body>
    </html>
  );
}
