// "Refund → savings" (/app/save, docs/INTERFACES.md §15): what a refund can be kept in, and the
// pure maths behind the page: daily closes, the 30-day "what if", and a plain-language liquidity
// and trust check. The data comes from Coingecko API (lib/coingecko.ts). Pure, tested.

export type OptionId = "usd" | "gold" | "btc" | "sol";

export type SaveOption = {
  id: OptionId;
  symbol: string;
  /** Solana mainnet mint. */
  mint: string;
  decimals: number;
  /** Coingecko coin id for the TRY price and the 30-day chart. */
  coinId: string;
};

/** The refund arrives as USDC; "usd" means keep it. Gold is XAUt0, the deepest gold token on Solana. */
export const SAVE_OPTIONS: SaveOption[] = [
  { id: "usd", symbol: "USDC", mint: "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v", decimals: 6, coinId: "usd-coin" },
  { id: "gold", symbol: "XAUt0", mint: "AymATz4TCL9sWNEEV9Kvyz45CHVhDZ6kUgjTJPzLpU9P", decimals: 6, coinId: "tether-gold" },
  { id: "btc", symbol: "cbBTC", mint: "cbbtcf3aa214zXHbiAZQwf4122FBYbraNdFqgw4iMij", decimals: 8, coinId: "coinbase-wrapped-btc" },
  { id: "sol", symbol: "SOL", mint: "So11111111111111111111111111111111111111112", decimals: 9, coinId: "solana" },
];

export const USDC_MINT = SAVE_OPTIONS[0].mint;

export type DayPrice = { day: string; price: number };

export type OptionData = SaveOption & {
  /** Lira per token, now. */
  priceTry: number | null;
  change24h: number | null;
  /** Daily closes in lira over the last 30 days, oldest first. */
  series: DayPrice[];
  /** Liquidity of the token's real Solana pools, in USD (realReserveUsd). */
  reserveUsd: number | null;
  holders: number | null;
  /** Share of the supply the 10 largest holders own, 0–100. */
  top10Pct: number | null;
  mintAuthority: boolean | null;
  freezeAuthority: boolean | null;
};

export type Snapshot = {
  /** When the data was read (ISO). */
  at: string;
  /** Lira per USDC. */
  usdcTry: number | null;
  options: OptionData[];
};

/** Hourly [ms, price] points → the last price of each UTC day, oldest first. */
export function dailyCloses(points: [number, number][]): DayPrice[] {
  const byDay = new Map<string, { t: number; price: number }>();
  for (const [t, price] of points) {
    if (!Number.isFinite(t) || !Number.isFinite(price) || price <= 0) continue;
    const day = new Date(t).toISOString().slice(0, 10);
    const cur = byDay.get(day);
    if (!cur || t >= cur.t) byDay.set(day, { t, price });
  }
  return [...byDay.entries()].sort(([a], [b]) => (a < b ? -1 : 1)).map(([day, v]) => ({ day, price: v.price }));
}

/** Change from the first to the last close, as a fraction (0.07 = +7%). Null with fewer than 2 closes. */
export function seriesChange(series: DayPrice[]): number | null {
  if (series.length < 2) return null;
  return series[series.length - 1].price / series[0].price - 1;
}

/** What `amountTry` lira put in at the first close would be worth at the last one. */
export function whatIf(amountTry: number, series: DayPrice[]): number | null {
  const c = seriesChange(series);
  return c === null ? null : amountTry * (1 + c);
}

/**
 * Rough price impact of swapping `amountUsd` into a token whose pools hold `reserveUsd` in total:
 * a constant-product pool holds about half its reserve on each side, so impact ≈ a / (r/2 + a).
 * An estimate for the plain-language check; the swap quote has the real number.
 */
export function priceImpact(amountUsd: number, reserveUsd: number | null): number | null {
  if (reserveUsd === null || !(reserveUsd > 0) || !(amountUsd >= 0)) return null;
  return amountUsd / (reserveUsd / 2 + amountUsd);
}

/** A pool whose reserve is more than this many times its 24 h volume is treated as fake or dead. */
export const MAX_RESERVE_PER_VOLUME = 50;

/**
 * The token's real liquidity on Solana: the sum of its top pools' reserves, leaving out pools
 * whose reserve dwarfs their trading. Spam pools quote a fake price for a worthless token and
 * claim billions in reserve (on Dec 4, four "MONERO / SOL" pools claimed $2.2 B each, making
 * SOL's `total_reserve_in_usd` $16 B). Leaving out a real but quiet pool only understates depth.
 * Null when no pool counts.
 */
export function realReserveUsd(pools: { reserveUsd: number | null; volume24hUsd: number | null }[]): number | null {
  let sum = 0;
  for (const p of pools) {
    if (p.reserveUsd === null || !(p.reserveUsd > 0) || p.volume24hUsd === null) continue;
    if (p.reserveUsd > p.volume24hUsd * MAX_RESERVE_PER_VOLUME) continue;
    sum += p.reserveUsd;
  }
  return sum > 0 ? sum : null;
}

export type Liquidity = "deep" | "ok" | "thin" | "unknown";

export function liquidity(amountUsd: number, reserveUsd: number | null): Liquidity {
  const i = priceImpact(amountUsd, reserveUsd);
  if (i === null) return "unknown";
  if (i < 0.005) return "deep";
  if (i < 0.02) return "ok";
  return "thin";
}

export type TrustNote = "issuer_controls" | "concentrated" | "few_holders";

/**
 * Things a newcomer should know before holding the token. Issuer-backed tokens (USDC, gold,
 * wrapped BTC) keep mint and freeze authority on purpose: that's a note, not a warning sign.
 */
export function trustNotes(o: Pick<OptionData, "mintAuthority" | "freezeAuthority" | "top10Pct" | "holders">): TrustNote[] {
  const notes: TrustNote[] = [];
  if (o.mintAuthority || o.freezeAuthority) notes.push("issuer_controls");
  if (o.top10Pct !== null && o.top10Pct > 80) notes.push("concentrated");
  if (o.holders !== null && o.holders < 1000) notes.push("few_holders");
  return notes;
}
