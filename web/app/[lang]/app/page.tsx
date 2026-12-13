import type { Metadata } from "next";
import { getLang, type LangParams } from "../../i18n";
import { pageMetadata } from "../../seo";
import Dashboard from "./Dashboard";

export async function generateMetadata(props: LangParams): Promise<Metadata> {
  return pageMetadata("app", await getLang(props));
}

export default async function AppPage(props: LangParams) {
  const lang = await getLang(props);
  const voiceEnabled = Boolean(process.env.ELEVENLABS_API_KEY && process.env.ELEVENLABS_AGENT_ID);
  return <Dashboard key={lang} initialLang={lang} voiceEnabled={voiceEnabled} />;
}
