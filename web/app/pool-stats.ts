import { loadPool } from "@/lib/pool";
import { formatDuration } from "@/lib/money";
import { PROGRAM_ID } from "@/lib/solana";
import type { Lang } from "./i18n-copy";

export { formatReadAt } from "@/lib/read-at";

export type PoolStats = {
  reserves: number; // micro-USDC
  active: number;
  totalPaid: number; // micro-USDC
  kurusPerUsdc: number;
  minAttestationGapSecs: number;
  readAt: string; // ISO timestamp recorded on successful read
};

/** Time the actual successful read, not the page render or the visitor's clock.
 * The full pool page has a larger budget than the two small summaries. */
export async function readPool(timeoutMs: number) {
  if (!PROGRAM_ID) return null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const data = await Promise.race([
      loadPool(),
      new Promise<null>((resolve) => {
        timer = setTimeout(() => resolve(null), timeoutMs);
      }),
    ]);
    if (data) return { ...data, readAt: new Date().toISOString() };
    console.warn("Devnet pool read timed out", timeoutMs);
  } catch {
    // An RPC error can include the provider's URL. Keep it out of page logs.
    console.warn("Devnet pool read failed");
  } finally {
    clearTimeout(timer);
  }
  return null;
}

export async function poolStats(): Promise<PoolStats | null> {
  const data = await readPool(4_000);
  if (!data) return null;
  const { pool, policies, readAt } = data;
  return {
    reserves: pool.reserves,
    active: policies.filter((p) => p.status === "active").length,
    totalPaid: pool.totalPaid,
    kurusPerUsdc: pool.kurusPerUsdc,
    minAttestationGapSecs: pool.minAttestationGapSecs,
    readAt,
  };
}

export function confirmationGap(stats: PoolStats | null, lang: Lang) {
  return {
    liveGap: stats ? formatDuration(stats.minAttestationGapSecs, lang) : null,
    isShortDevnetGap: !!stats && stats.minAttestationGapSecs < 86_400,
  };
}
