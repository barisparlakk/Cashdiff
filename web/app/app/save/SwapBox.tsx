"use client";

import { useState } from "react";
import { useWallet } from "@solana/wallet-adapter-react";
import { useWalletModal } from "@solana/wallet-adapter-react-ui";
import { VersionedTransaction } from "@solana/web3.js";
import { MAX_MICRO_USDC, MIN_MICRO_USDC, scaleQuote, swapRow, type RefQuote, type SwapRow } from "@/lib/jupiter";
import type { OptionData } from "@/lib/savings";
import { formatTry } from "@/lib/money";
import { supabase } from "@/lib/supabase";
import type { Lang } from "../../i18n-copy";
import type { SaveCopy } from "./copy";

type Order = { requestId: string; transaction: string | null; inAmount?: string; outAmount: string; inUsdValue?: number; outUsdValue?: number; error?: string; errorMessage?: string };
type State =
  | { s: "idle" }
  | { s: "quoting" }
  | { s: "quoted"; order: Order }
  | { s: "signing" }
  | { s: "done"; signature: string; out: string }
  | { s: "error"; msg: string };

const b64ToBytes = (b64: string) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
const bytesToB64 = (b: Uint8Array) => btoa(Array.from(b, (x) => String.fromCharCode(x)).join(""));

/**
 * Records a landed swap in `savings_swaps` with the user's own session (RLS: own rows only).
 * Best effort: without a session there's nothing to save it to, and a failure never hides the
 * swap, which is already on-chain. 23505 means the row is already there.
 */
async function saveSwap(row: SwapRow) {
  const db = supabase();
  if (!db) return;
  try {
    const { data } = await db.auth.getSession();
    if (!data.session) return;
    const { error } = await db.from("savings_swaps").insert(row);
    if (error && error.code !== "23505") console.error("savings_swaps:", error.message);
  } catch (e) {
    console.error("savings_swaps:", e);
  }
}

/**
 * Swap the amount (in USDC) into this option: quote from Jupiter, sign in the user's own wallet,
 * Jupiter lands it (docs/INTERFACES.md §15). Needs a wallet that can sign: Phantom, Solflare.
 */
export default function SwapBox({
  o,
  refQuote,
  microUsdc,
  liraValue,
  lang,
  t,
}: {
  o: OptionData;
  refQuote: RefQuote | null;
  microUsdc: number; liraValue: number; lang: Lang; t: SaveCopy }) {
  const { publicKey, signTransaction } = useWallet();
  const { setVisible } = useWalletModal();
  const [st, setSt] = useState<State>({ s: "idle" });
  const tooSmall = microUsdc < MIN_MICRO_USDC;
  const tooBig = microUsdc > MAX_MICRO_USDC;
  const fmtOut = (raw: string) =>
    (Number(raw) / 10 ** o.decimals).toLocaleString(lang === "tr" ? "tr-TR" : "en-GB", { maximumSignificantDigits: 4 });

  async function quote() {
    if (!publicKey) return setVisible(true);
    setSt({ s: "quoting" });
    try {
      const q = new URLSearchParams({ outputMint: o.mint, amount: String(microUsdc), taker: publicKey.toBase58() });
      const res = await fetch(`/api/swap/order?${q}`);
      const order = (await res.json()) as Order;
      if (!order.transaction) {
        const why = order.errorMessage ?? order.error ?? "";
        return setSt({ s: "error", msg: /insufficient/i.test(why) ? t.swap.noFunds : t.swap.failed });
      }
      setSt({ s: "quoted", order });
    } catch {
      setSt({ s: "error", msg: t.swap.failed });
    }
  }

  async function confirm(order: Order) {
    if (!signTransaction || !order.transaction) return setSt({ s: "error", msg: t.swap.cantSign });
    setSt({ s: "signing" });
    try {
      const tx = VersionedTransaction.deserialize(b64ToBytes(order.transaction));
      const signed = await signTransaction(tx);
      const res = await fetch("/api/swap/execute", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ signedTransaction: bytesToB64(signed.serialize()), requestId: order.requestId }),
      });
      const r = (await res.json()) as { status?: string; signature?: string; inputAmountResult?: string; outputAmountResult?: string; error?: string };
      if (r.status !== "Success" || !r.signature) return setSt({ s: "error", msg: t.swap.failed });
      const row = publicKey && swapRow({ wallet: publicKey.toBase58(), outputMint: o.mint, liraValue, order, result: r });
      if (row) void saveSwap(row);
      setSt({ s: "done", signature: r.signature, out: fmtOut(r.outputAmountResult ?? order.outAmount) });
    } catch (e) {
      // Closing the wallet popup rejects; that isn't an error worth shouting about.
      const rejected = /reject|cancel|declin/i.test(String((e as Error)?.message));
      setSt(rejected ? { s: "idle" } : { s: "error", msg: t.swap.failed });
    }
  }

  if (st.s === "done") {
    return (
      <div className="save-swap" role="status">
        <p className="save-swap-done">{t.swap.done(st.out, o.symbol)}</p>
        <a href={`https://solscan.io/tx/${st.signature}`} target="_blank" rel="noopener">
          {t.swap.viewTx}
        </a>
      </div>
    );
  }

  // Before a wallet is involved: Jupiter's reference price scaled to this amount.
  const preview = st.s === "quoted" || tooSmall || tooBig ? null : scaleQuote(refQuote, microUsdc);

  return (
    <div className="save-swap">
      {preview !== null && preview > 0 && (
        <p className="save-swap-preview">{t.swap.preview(formatTry(Math.round(liraValue * 100), lang), fmtOut(String(preview)), o.symbol)}</p>
      )}
      {st.s === "quoted" ? (
        <>
          <p>
            {t.swap.quote(formatTry(Math.round(liraValue * 100), lang), fmtOut(st.order.outAmount), o.symbol)}
          </p>
          <div className="save-swap-actions">
            <button type="button" className="btn btn-small" onClick={() => confirm(st.order)}>
              {t.swap.confirm}
            </button>
            <button type="button" className="btn btn-small btn-ghost" onClick={() => setSt({ s: "idle" })}>
              {t.swap.cancel}
            </button>
          </div>
          <p className="save-small">{t.swap.ownWallet}</p>
        </>
      ) : (
        <button
          type="button"
          className="btn btn-small"
          disabled={tooSmall || tooBig || st.s === "quoting" || st.s === "signing"}
          onClick={quote}
        >
          {st.s === "quoting" ? t.swap.quoting : st.s === "signing" ? t.swap.signing : publicKey ? t.swap.cta[o.id] : t.swap.connect}
        </button>
      )}
      {(tooSmall || tooBig) && <p className="save-small">{tooSmall ? t.swap.tooSmall : t.swap.tooBig}</p>}
      {st.s === "error" && (
        <p className="error" role="alert">
          {st.msg}
        </p>
      )}
    </div>
  );
}
