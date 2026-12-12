// Server side of the language switch. Every page lives under app/[lang] and is built once per
// language; next.config.ts rewrites /pool to /tr/pool or /en/pool from the `lang` cookie (else
// the browser's Accept-Language), so the URLs stay the same and no page reads cookies itself.
import type { Lang } from "./i18n-copy";

export const LANGS: Lang[] = ["tr", "en"];

export type LangParams = { params: Promise<{ lang: string }> };

/** Both languages, for generateStaticParams in app/[lang]/layout.tsx. */
export function langParams() {
  return LANGS.map((lang) => ({ lang }));
}

/** The page's language from its route segment. Anything unknown is Turkish, the default. */
export async function getLang({ params }: LangParams): Promise<Lang> {
  const { lang } = await params;
  return lang === "en" ? "en" : "tr";
}
