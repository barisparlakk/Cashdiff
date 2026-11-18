import Landing from "./Landing";
import MoneyBackground from "./MoneyBackground";
import { getLang } from "./i18n";

export default async function Home() {
  const lang = await getLang();
  return (
    <>
      <MoneyBackground />
      {/* key: a new cookie value means a fresh render in that language */}
      <Landing key={lang} initialLang={lang} />
    </>
  );
}
