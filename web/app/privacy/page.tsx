import type { Metadata } from "next";
import { getLang } from "../i18n";
import LegalPage from "../legal/LegalPage";
import { pageMetadata } from "../seo";
import { privacyCopy } from "./copy";

export async function generateMetadata(): Promise<Metadata> {
  return pageMetadata("privacy", await getLang());
}

export default async function PrivacyPage() {
  const lang = await getLang();
  return <LegalPage lang={lang} copy={privacyCopy[lang]} current="privacy" />;
}
