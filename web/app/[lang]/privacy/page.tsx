import type { Metadata } from "next";
import { getLang, type LangParams } from "../../i18n";
import LegalPage from "../../legal/LegalPage";
import { pageMetadata } from "../../seo";
import { privacyCopy } from "./copy";

export async function generateMetadata(props: LangParams): Promise<Metadata> {
  return pageMetadata("privacy", await getLang(props));
}

export default async function PrivacyPage(props: LangParams) {
  const lang = await getLang(props);
  const other = lang === "tr" ? "en" : "tr";
  return (
    <LegalPage
      lang={lang}
      copy={privacyCopy[lang]}
      aliasIds={privacyCopy[other].sections.map((s) => s.id)}
    />
  );
}
