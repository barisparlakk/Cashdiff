import Landing from "../Landing";
import { poolStats } from "../pool-stats";
import { getLang, type LangParams } from "../i18n";

// Static page, rebuilt in the background at most once a minute so the pool numbers stay fresh
// without a devnet read on every visit.
export const revalidate = 60;

export default async function Home(props: LangParams) {
  const [lang, stats] = await Promise.all([getLang(props), poolStats()]);
  return <Landing lang={lang} stats={stats} />;
}
