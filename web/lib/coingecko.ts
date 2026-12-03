// Coingecko API on the server (docs/INTERFACES.md §15). The key never reaches the browser.
//   COINGECKO_API_KEY       a paid key (the Long Tail hackathon's Analyst key): pro-api.coingecko.com
//   COINGECKO_DEMO_API_KEY  a free demo key: api.coingecko.com
//   neither                 the keyless public API (low rate limit; fine for local development)
// Every read is cached by Next.js for 5 minutes, so the page costs about 13 calls per 5 minutes.
import { dailyCloses, realReserveUsd, SAVE_OPTIONS, type OptionData, type Snapshot } from "./savings.ts";

const REVALIDATE_SECS = 300;
const TIMEOUT_MS = 8_000;

type Api = { base: string; onchain: string; headers: Record<string, string> };

export function coingeckoApi(env: Record<string, string | undefined> = process.env): Api {
  if (env.COINGECKO_API_KEY) {
    const base = "https://pro-api.coingecko.com/api/v3";
    return { base, onchain: `${base}/onchain`, headers: { "x-cg-pro-api-key": env.COINGECKO_API_KEY } };
  }
  if (env.COINGECKO_DEMO_API_KEY) {
    const base = "https://api.coingecko.com/api/v3";
    return { base, onchain: `${base}/onchain`, headers: { "x-cg-demo-api-key": env.COINGECKO_DEMO_API_KEY } };
  }
  // Keyless: Coingecko's public API, and its public onchain (GeckoTerminal) API.
  return { base: "https://api.coingecko.com/api/v3", onchain: "https://api.geckoterminal.com/api/v2", headers: {} };
}

async function get<T>(api: Api, url: string): Promise<T> {
  const res = await fetch(url, {
    headers: { accept: "application/json", ...api.headers },
    next: { revalidate: REVALIDATE_SECS },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!res.ok) throw new Error(`Coingecko ${res.status} ${url.replace(/\?.*/, "")}`);
  return res.json() as Promise<T>;
}

const num = (v: unknown): number | null => {
  const n = typeof v === "number" ? v : typeof v === "string" ? Number(v) : NaN;
  return Number.isFinite(n) ? n : null;
};
const yes = (v: unknown): boolean | null => (v === "yes" ? true : v === "no" ? false : null);

/** Prices, 30-day charts, liquidity and holder data for every option. Parts that fail are null. */
export async function loadSavings(): Promise<Snapshot> {
  const api = coingeckoApi();
  const ids = SAVE_OPTIONS.map((o) => o.coinId).join(",");
  const prices = await get<Record<string, { try?: number; try_24h_change?: number }>>(
    api,
    `${api.base}/simple/price?ids=${ids}&vs_currencies=try&include_24hr_change=true`,
  ).catch((e) => (console.warn("savings prices:", e.message), {} as Record<string, { try?: number; try_24h_change?: number }>));

  const options = await Promise.all(
    SAVE_OPTIONS.map(async (o): Promise<OptionData> => {
      const [chart, pools, info] = await Promise.all([
        get<{ prices: [number, number][] }>(api, `${api.base}/coins/${o.coinId}/market_chart?vs_currency=try&days=30`).catch(
          (e) => (console.warn("savings chart:", e.message), null),
        ),
        // Top pools rather than the token's total_reserve_in_usd, which counts spam pools (realReserveUsd).
        get<{ data: { attributes: { reserve_in_usd?: unknown; volume_usd?: { h24?: unknown } } }[] }>(
          api,
          `${api.onchain}/networks/solana/tokens/${o.mint}/pools`,
        ).catch((e) => (console.warn("savings pools:", e.message), null)),
        get<{ data: { attributes: Record<string, any> } }>(api, `${api.onchain}/networks/solana/tokens/${o.mint}/info`).catch(
          (e) => (console.warn("savings info:", e.message), null),
        ),
      ]);
      const p = prices[o.coinId];
      const a = info?.data.attributes;
      return {
        ...o,
        priceTry: num(p?.try),
        change24h: num(p?.try_24h_change),
        series: chart ? dailyCloses(chart.prices).slice(-31) : [],
        reserveUsd: pools
          ? realReserveUsd(pools.data.map((p) => ({ reserveUsd: num(p.attributes.reserve_in_usd), volume24hUsd: num(p.attributes.volume_usd?.h24) })))
          : null,
        holders: num(a?.holders?.count),
        top10Pct: num(a?.holders?.distribution_percentage?.top_10),
        mintAuthority: yes(a?.mint_authority),
        freezeAuthority: yes(a?.freeze_authority),
      };
    }),
  );
  return { at: new Date().toISOString(), usdcTry: options.find((o) => o.id === "usd")?.priceTry ?? null, options };
}
