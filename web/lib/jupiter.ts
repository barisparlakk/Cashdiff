// Swaps for the save page (docs/INTERFACES.md §15) through Jupiter's Swap API V2, proxied by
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

/**
 * The no-wallet price on each card: the server gets one reference quote per option for
 * REF_MICRO_USDC (cached a minute, so 3 Jupiter calls a minute however many people visit), and
 * the card scales it to the amount typed in. The pools are deep for refund-sized amounts, so
 * scaling is close; the real quote is fetched again when the user taps swap.
 */
export const REF_MICRO_USDC = 10_000_000;

export type RefQuote = { inMicroUsdc: number; outRaw: number };

/** Raw output units for `microUsdc`, scaled from a reference quote. Null without a usable quote. */
export function scaleQuote(ref: RefQuote | null | undefined, microUsdc: number): number | null {
  if (!ref || !(ref.inMicroUsdc > 0) || !(ref.outRaw > 0) || !(microUsdc > 0)) return null;
  return Math.floor((ref.outRaw * microUsdc) / ref.inMicroUsdc);
}

/** Reads a reference quote out of a Jupiter /order answer. */
export function refQuoteFrom(order: unknown): RefQuote | null {
  const o = (order ?? {}) as Record<string, unknown>;
  const inAmt = Number(o.inAmount);
  const outAmt = Number(o.outAmount);
  if (!Number.isFinite(inAmt) || !Number.isFinite(outAmt) || inAmt <= 0 || outAmt <= 0) return null;
  return { inMicroUsdc: inAmt, outRaw: outAmt };
}

/** A `savings_swaps` row (supabase/migrations/20261204000000_savings_swaps.sql). */
export type SwapRow = {
  wallet: string;
  input_mint: string;
  output_mint: string;
  in_amount: number;
  out_amount: number;
  lira_value_kurus: number;
  request_id: string | null;
  tx_signature: string;
};

const SIGNATURE = /^[1-9A-HJ-NP-Za-km-z]{64,90}$/;
const posInt = (v: unknown) => {
  const n = Number(v);
  return Number.isSafeInteger(n) && n > 0 ? n : null;
};

/**
 * The row to save after Jupiter's /execute returns Success. Amounts come from the execute answer
 * (what actually landed), falling back to the order. Null when anything would fail the table's checks.
 */
export function swapRow(s: {
  wallet: string;
  outputMint: string;
  liraValue: number;
  order: { requestId?: string; inAmount?: unknown; outAmount?: unknown };
  result: { signature?: string; inputAmountResult?: unknown; outputAmountResult?: unknown };
}): SwapRow | null {
  const inAmount = posInt(s.result.inputAmountResult) ?? posInt(s.order.inAmount);
  const outAmount = posInt(s.result.outputAmountResult) ?? posInt(s.order.outAmount);
  const kurus = Math.round(s.liraValue * 100);
  const sig = s.result.signature ?? "";
  if (!BASE58.test(s.wallet) || !OUTPUTS.has(s.outputMint) || !SIGNATURE.test(sig)) return null;
  if (inAmount === null || outAmount === null || !(kurus > 0)) return null;
  const id = s.order.requestId && s.order.requestId.length <= 200 ? s.order.requestId : null;
  return {
    wallet: s.wallet,
    input_mint: USDC_MINT,
    output_mint: s.outputMint,
    in_amount: inAmount,
    out_amount: outAmount,
    lira_value_kurus: kurus,
    request_id: id,
    tx_signature: sig,
  };
}
