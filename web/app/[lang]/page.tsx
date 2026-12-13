import Landing from "../Landing";
import { poolStats } from "../pool-stats";
import MoneyBackground from "../MoneyBackground";
import { getLang, type LangParams } from "../i18n";

// Static page, rebuilt in the background at most once a minute so the pool numbers stay fresh
// without a devnet read on every visit.
export const revalidate = 60;

export default async function Home(props: LangParams) {
  const [lang, stats] = await Promise.all([getLang(props), poolStats()]);
  return (
    <>
      {/* The drifting money diffs stay behind the hero, not the whole scroll. */}
      <div className="home-backdrop" aria-hidden="true">
        <MoneyBackground />
      </div>
      <Landing lang={lang} stats={stats} />
    </>
  );
}
