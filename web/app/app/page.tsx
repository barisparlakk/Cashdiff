import type { Metadata } from "next";
import { getLang } from "../i18n";
import { pageMetadata } from "../seo";
import Dashboard from "./Dashboard";

export async function generateMetadata(): Promise<Metadata> {
  return pageMetadata("app", await getLang());
}

export default async function AppPage() {
  const lang = await getLang();
  // "Ask CashDiff" shows only once both server-only ElevenLabs settings exist (issue #64).
  const askEnabled = Boolean(process.env.ELEVENLABS_API_KEY && process.env.ELEVENLABS_AGENT_ID);
  return <Dashboard key={lang} initialLang={lang} askEnabled={askEnabled} />;
}
