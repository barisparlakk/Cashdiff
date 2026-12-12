import { loadPool } from "@/lib/pool";
import { PROGRAM_ID } from "@/lib/solana";
import Landing, { type PoolStats } from "../Landing";
import MoneyBackground from "../MoneyBackground";
import { getLang, type LangParams } from "../i18n";

// Static page, rebuilt in the background at most once a minute so the pool numbers stay fresh
// without a devnet read on every visit.
export const revalidate = 60;

const STATS_TIMEOUT_MS = 4_000;

/**
 * Live pool numbers for the front page, never allowed to hold the page up: if devnet is slow
 * or down, this build of the page shows without them until the next one.
 */
async function poolStats(): Promise<PoolStats | null> {
  const read = loadPool()
    .then(({ pool, policies }) => ({
      reserves: pool.reserves,
      active: policies.filter((p) => p.status === "active").length,
      totalPaid: pool.totalPaid,
      kurusPerUsdc: pool.kurusPerUsdc,
      minAttestationGapSecs: pool.minAttestationGapSecs,
    }))
    .catch((e) => {
      console.warn("front page pool stats", e);
      return null;
    });
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<null>((resolve) => {
    timer = setTimeout(() => resolve(null), STATS_TIMEOUT_MS);
  });
  const stats = await Promise.race([read, timeout]);
  clearTimeout(timer);
  return stats;
}

export default async function Home(props: LangParams) {
  const [lang, stats] = await Promise.all([getLang(props), poolStats()]);
  return (
    <>
      {/* The drifting money diffs stay behind the hero, not the whole scroll. */}
      <div className="home-backdrop" aria-hidden="true">
        <MoneyBackground />
      </div>
      <Landing key={lang} initialLang={lang} stats={stats} programId={PROGRAM_ID?.toBase58() ?? null} />
    </>
  );
}
