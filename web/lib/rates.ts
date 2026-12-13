// The agent's TRY→USDC readings (Supabase `fx_rates`, readable by everyone: docs/INTERFACES.md
// §6 and §11), for the pool page's rate history. Read on the server with the public anon key.
import type { RatePoint } from "./rate-chart";

const DAYS = 7;
const TIMEOUT_MS = 4_000;

/** Readings from the last `days` days, oldest first. Null if they can't be read. */
export async function loadRateHistory(days = DAYS): Promise<RatePoint[] | null> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  const since = new Date(Date.now() - days * 86_400_000).toISOString();
  try {
    const res = await fetch(
      `${url}/rest/v1/fx_rates?select=observed_at,kurus_per_usdc,posted` +
        `&observed_at=gte.${encodeURIComponent(since)}&order=observed_at.asc&limit=2000`,
      {
        headers: { apikey: key, Authorization: `Bearer ${key}` },
        next: { revalidate: 60 }, // matches the pool page, which rebuilds once a minute
        signal: AbortSignal.timeout(TIMEOUT_MS),
      },
    );
    if (!res.ok) throw new Error(`fx_rates: HTTP ${res.status}`);
    const rows = (await res.json()) as { observed_at: string; kurus_per_usdc: number | null; posted: boolean }[];
    // A round where the sources disagreed is stored without a rate; Number(null) would plot ₺0.
    return rows
      .filter((r) => r.kurus_per_usdc !== null && Number(r.kurus_per_usdc) > 0)
      .map((r) => ({ at: r.observed_at, kurus: Number(r.kurus_per_usdc), posted: Boolean(r.posted) }));
  } catch (e) {
    console.warn("rate history:", e);
    return null;
  }
}
