import { getLang } from "../i18n";
import Dashboard from "./Dashboard";

export default async function AppPage() {
  const lang = await getLang();
  return <Dashboard key={lang} initialLang={lang} />;
}
