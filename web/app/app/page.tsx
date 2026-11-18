import type { Metadata } from "next";
import { getLang } from "../i18n";
import { pageMetadata } from "../seo";
import Dashboard from "./Dashboard";

export async function generateMetadata(): Promise<Metadata> {
  return pageMetadata("app", await getLang());
}

export default async function AppPage() {
  const lang = await getLang();
  return <Dashboard key={lang} initialLang={lang} />;
}
