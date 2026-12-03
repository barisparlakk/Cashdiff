import { NextResponse } from "next/server";
import { jupiterHeaders, orderUrl } from "@/lib/jupiter";

// GET /api/swap/order?outputMint&amount&taker: a Jupiter quote, and with `taker` a transaction
// for that wallet to sign (docs/INTERFACES.md §14). USDC → save options only.
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  const check = orderUrl({ outputMint: q.get("outputMint"), amount: q.get("amount"), taker: q.get("taker") });
  if (!check.ok) return NextResponse.json({ error: check.error }, { status: 400 });
  try {
    const res = await fetch(check.url, {
      headers: { accept: "application/json", ...jupiterHeaders() },
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });
    const body = await res.json();
    return NextResponse.json(body, { status: res.ok ? 200 : res.status });
  } catch (e) {
    console.error("swap order:", e);
    return NextResponse.json({ error: "jupiter_unreachable" }, { status: 502 });
  }
}
