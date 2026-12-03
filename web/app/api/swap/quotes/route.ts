import { NextResponse } from "next/server";
import { jupiterHeaders, orderUrl, REF_MICRO_USDC, refQuoteFrom, type RefQuote } from "@/lib/jupiter";
import { SAVE_OPTIONS, USDC_MINT, type OptionId } from "@/lib/savings";

// GET /api/swap/quotes: one Jupiter reference quote per save option for REF_MICRO_USDC, with no
// wallet, so every card can show a price before anyone connects (docs/INTERFACES.md §15).
// Cached for a minute: at most 3 Jupiter calls a minute, within the keyless limit.
export const revalidate = 60;

export async function GET() {
  const quotes: Partial<Record<OptionId, RefQuote | null>> = {};
  // One after another, not in parallel: keyless Jupiter allows about one request every 2 s.
  for (const o of SAVE_OPTIONS) {
    if (o.mint === USDC_MINT) continue;
    const check = orderUrl({ outputMint: o.mint, amount: String(REF_MICRO_USDC) });
    if (!check.ok) continue;
    quotes[o.id] = await fetch(check.url, {
      headers: { accept: "application/json", ...jupiterHeaders() },
      next: { revalidate: 60 },
      signal: AbortSignal.timeout(8_000),
    })
      .then((r) => (r.ok ? r.json() : null))
      .then(refQuoteFrom)
      .catch((e) => (console.warn("swap quotes:", o.id, e?.message), null));
  }
  return NextResponse.json({ at: new Date().toISOString(), quotes });
}
