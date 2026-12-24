import { loadPool } from "@/lib/pool";
import { formatDuration } from "@/lib/money";
import type { Lang } from "./i18n-copy";

export type PoolStats = {
  reserves: number; // micro-USDC
  active: number;
  totalPaid: number; // micro-USDC
  kurusPerUsdc: number;
  minAttestationGapSecs: number;
  readAt: string; // ISO timestamp
};

const STATS_TIMEOUT_MS = 4_000;

// Both pages revalidate every 60 seconds. If devnet is slow, omit stats until the next build.
export async function poolStats(): Promise<PoolStats | null> {
  const read = loadPool()
    .then(({ pool, policies }) => ({
      reserves: pool.reserves,
      active: policies.filter((p) => p.status === "active").length,
      totalPaid: pool.totalPaid,
      kurusPerUsdc: pool.kurusPerUsdc,
      minAttestationGapSecs: pool.minAttestationGapSecs,
      readAt: new Date().toISOString(),
    }))
    .catch((e) => {
      console.warn("public page pool stats", e);
      return null;
    });
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<null>((resolve) => {
    timer = setTimeout(() => resolve(null), STATS_TIMEOUT_MS);
  });
  try {
    return await Promise.race([read, timeout]);
  } finally {
    clearTimeout(timer);
  }
}

export function formatReadAt(iso: string, lang: Lang): string {
  return new Date(iso).toLocaleString(lang === "tr" ? "tr-TR" : "en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Europe/Istanbul",
  });
}

export function confirmationGap(stats: PoolStats | null, lang: Lang) {
  return {
    liveGap: stats ? formatDuration(stats.minAttestationGapSecs, lang) : null,
    isShortDevnetGap: !!stats && stats.minAttestationGapSecs < 86_400,
  };
}
