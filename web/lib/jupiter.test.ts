import { test } from "node:test";
import assert from "node:assert/strict";
import { executeBody, jupiterHeaders, microUsdcForTry, orderUrl, refQuoteFrom, scaleQuote, swapRow } from "./jupiter.ts";
import { SAVE_OPTIONS, USDC_MINT } from "./savings.ts";

const GOLD = SAVE_OPTIONS.find((o) => o.id === "gold")!.mint;
const WALLET = "41bWnXuUpGY6vYEhD9fq4eY1TrpdgUVpLMcDW5CZm9eS";

test("orders: USDC into a save option only, within the amount range", () => {
  const ok = orderUrl({ outputMint: GOLD, amount: "4000000", taker: WALLET });
  assert.ok(ok.ok);
  const u = new URL(ok.url);
  assert.equal(u.searchParams.get("inputMint"), USDC_MINT);
  assert.equal(u.searchParams.get("outputMint"), GOLD);
  assert.equal(u.searchParams.get("taker"), WALLET);
  assert.ok(orderUrl({ outputMint: GOLD, amount: "4000000" }).ok, "a quote needs no wallet");

  assert.deepEqual(orderUrl({ outputMint: USDC_MINT, amount: "4000000" }), { ok: false, error: "unsupported_token" });
  assert.deepEqual(orderUrl({ outputMint: "So11111111111111111111111111111111111111113", amount: "4000000" }), { ok: false, error: "unsupported_token" });
  assert.deepEqual(orderUrl({ outputMint: GOLD, amount: "4e6" }), { ok: false, error: "bad_amount" });
  assert.deepEqual(orderUrl({ outputMint: GOLD, amount: "99999" }), { ok: false, error: "amount_out_of_range" });
  assert.deepEqual(orderUrl({ outputMint: GOLD, amount: "500000001" }), { ok: false, error: "amount_out_of_range" });
  assert.deepEqual(orderUrl({ outputMint: GOLD, amount: "4000000", taker: "0OIl&x=1" }), { ok: false, error: "bad_wallet" });
});

test("execute: a base64 transaction and a request id, nothing else", () => {
  assert.deepEqual(executeBody({ signedTransaction: "AQAB+/9=", requestId: "01a23dbe-416f-739e", extra: 1 }), {
    ok: true,
    body: { signedTransaction: "AQAB+/9=", requestId: "01a23dbe-416f-739e" },
  });
  assert.equal(executeBody({ signedTransaction: "not base64!", requestId: "01a23dbe" }).ok, false);
  assert.equal(executeBody({ signedTransaction: "AQAB", requestId: "../x" }).ok, false);
  assert.equal(executeBody(null).ok, false);
});

test("the Jupiter key only goes in a header, and lira converts to micro-USDC", () => {
  assert.deepEqual(jupiterHeaders({ JUPITER_API_KEY: "jup_x" }), { "x-api-key": "jup_x" });
  assert.deepEqual(jupiterHeaders({}), {});
  assert.equal(microUsdcForTry(200, 50), 4_000_000);
  assert.equal(microUsdcForTry(200, null), 0);
  assert.equal(microUsdcForTry(0, 50), 0);
});

test("no-wallet price: a reference quote scales to the amount typed in", () => {
  const ref = refQuoteFrom({ inAmount: "10000000", outAmount: "2690", transaction: null });
  assert.deepEqual(ref, { inMicroUsdc: 10_000_000, outRaw: 2690 });
  assert.equal(scaleQuote(ref, 4_000_000), 1076); // $4 → 1076 raw XAUt0, as Jupiter quoted on Dec 4
  assert.equal(scaleQuote(ref, 0), null);
  assert.equal(scaleQuote(null, 4_000_000), null);
  assert.equal(refQuoteFrom({ errorMessage: "Route not found" }), null);
  assert.equal(refQuoteFrom({ inAmount: "0", outAmount: "5" }), null);
  assert.equal(refQuoteFrom(null), null);
});

test("savings_swaps row: from what landed, or null when the table would refuse it", () => {
  const SIG = "5".repeat(88);
  const base = { wallet: WALLET, outputMint: GOLD, liraValue: 100, order: { requestId: "req-1", inAmount: "1960000", outAmount: "520" }, result: { signature: SIG, inputAmountResult: "1960000", outputAmountResult: "523" } };
  assert.deepEqual(swapRow(base), {
    wallet: WALLET, input_mint: USDC_MINT, output_mint: GOLD, in_amount: 1960000, out_amount: 523,
    lira_value_kurus: 10000, request_id: "req-1", tx_signature: SIG,
  });
  // Execute without amounts: fall back to the order.
  assert.equal(swapRow({ ...base, result: { signature: SIG } })?.out_amount, 520);
  assert.equal(swapRow({ ...base, outputMint: USDC_MINT }), null);
  assert.equal(swapRow({ ...base, result: { ...base.result, signature: "nope" } }), null);
  assert.equal(swapRow({ ...base, wallet: "0xabc" }), null);
  assert.equal(swapRow({ ...base, liraValue: 0 }), null);
  assert.equal(swapRow({ ...base, order: {}, result: { signature: SIG } }), null);
  assert.equal(swapRow({ ...base, order: { ...base.order, requestId: "x".repeat(201) } })?.request_id, null);
});
