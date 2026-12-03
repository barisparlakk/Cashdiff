import { NextResponse } from "next/server";
import { executeBody, JUPITER_BASE, jupiterHeaders } from "@/lib/jupiter";

// POST /api/swap/execute {signedTransaction, requestId}: Jupiter lands the transaction the user's
// wallet signed for an order from /api/swap/order (docs/INTERFACES.md §14).
export async function POST(req: Request) {
  const check = executeBody(await req.json().catch(() => null));
  if (!check.ok) return NextResponse.json({ error: check.error }, { status: 400 });
  try {
    const res = await fetch(`${JUPITER_BASE}/execute`, {
      method: "POST",
      headers: { "content-type": "application/json", accept: "application/json", ...jupiterHeaders() },
      body: JSON.stringify(check.body),
      cache: "no-store",
      signal: AbortSignal.timeout(60_000),
    });
    const body = await res.json();
    return NextResponse.json(body, { status: res.ok ? 200 : res.status });
  } catch (e) {
    console.error("swap execute:", e);
    return NextResponse.json({ error: "jupiter_unreachable" }, { status: 502 });
  }
}
