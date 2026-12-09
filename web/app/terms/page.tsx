import type { Metadata } from "next";
import { getLang } from "../i18n";
import LegalPage from "../legal/LegalPage";
import { pageMetadata } from "../seo";
import { termsCopy } from "./copy";

export async function generateMetadata(): Promise<Metadata> {
  return pageMetadata("terms", await getLang());
}

export default async function TermsPage() {
  const lang = await getLang();
  return <LegalPage lang={lang} copy={termsCopy[lang]} current="terms" />;
}
