// Swaps for the save page (docs/INTERFACES.md §14) through Jupiter's Swap API V2, proxied by
// /api/swap/* so an optional JUPITER_API_KEY stays on the server. Only USDC → one of the save
// options is allowed, within a small amount range: the proxy can't be used as a general swap API.
// The user's own wallet signs; CashDiff never holds the funds. Pure, tested.
import { SAVE_OPTIONS, USDC_MINT } from "./savings.ts";

export const JUPITER_BASE = "https://api.jup.ag/swap/v2";
/** 0.10–500 USDC (micro-USDC). A refund is at most a few USDC; this leaves room for saved-up ones. */
export const MIN_MICRO_USDC = 100_000;
export const MAX_MICRO_USDC = 500_000_000;

const BASE58 = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;
const OUTPUTS = new Set(SAVE_OPTIONS.filter((o) => o.mint !== USDC_MINT).map((o) => o.mint));

export const jupiterHeaders = (env: Record<string, string | undefined> = process.env): Record<string, string> =>
  env.JUPITER_API_KEY ? { "x-api-key": env.JUPITER_API_KEY } : {};

export type OrderCheck = { ok: true; url: string } | { ok: false; error: string };

/** Checks an order request from the browser and builds the Jupiter URL. */
export function orderUrl(q: { outputMint?: string | null; amount?: string | null; taker?: string | null }): OrderCheck {
  const { outputMint, amount, taker } = q;
  if (!outputMint || !OUTPUTS.has(outputMint)) return { ok: false, error: "unsupported_token" };
  if (!amount || !/^\d{1,12}$/.test(amount)) return { ok: false, error: "bad_amount" };
  const n = Number(amount);
  if (n < MIN_MICRO_USDC || n > MAX_MICRO_USDC) return { ok: false, error: "amount_out_of_range" };
  if (taker && !BASE58.test(taker)) return { ok: false, error: "bad_wallet" };
  const p = new URLSearchParams({ inputMint: USDC_MINT, outputMint, amount: String(n) });
  if (taker) p.set("taker", taker);
  return { ok: true, url: `${JUPITER_BASE}/order?${p}` };
}

/** Checks an execute request: a base64 signed transaction and the order's request id. */
export function executeBody(b: unknown): { ok: true; body: { signedTransaction: string; requestId: string } } | { ok: false; error: string } {
  const o = (b ?? {}) as Record<string, unknown>;
  const tx = o.signedTransaction;
  const id = o.requestId;
  if (typeof tx !== "string" || tx.length > 4000 || !/^[A-Za-z0-9+/]+={0,2}$/.test(tx)) return { ok: false, error: "bad_transaction" };
  if (typeof id !== "string" || !/^[A-Za-z0-9-]{8,64}$/.test(id)) return { ok: false, error: "bad_request_id" };
  return { ok: true, body: { signedTransaction: tx, requestId: id } };
}

/** micro-USDC for an amount in lira at the current USDC/TRY price; 0 when unknown. */
export const microUsdcForTry = (lira: number, usdcTry: number | null) =>
  usdcTry && usdcTry > 0 && lira > 0 ? Math.floor((lira / usdcTry) * 1e6) : 0;
