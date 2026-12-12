import { NextResponse } from "next/server";
import { checkFeedback } from "@/lib/feedback";

// POST /api/feedback {kind, message, email?, lang, website}: the front page's feedback form.
// Stored in the Supabase `feedback` table (docs/INTERFACES.md §6). RLS lets the anon key insert
// only, so nobody can read the messages back through it.
export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const check = checkFeedback(body);
  if (!check.ok) return NextResponse.json({ code: check.code }, { status: 400 });
  if (check.row === null) return NextResponse.json({ ok: true }); // the bot field: drop it quietly

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) {
    console.error("feedback: NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY is not set");
    return NextResponse.json({ code: "not_open" }, { status: 503 });
  }

  let res: Response;
  try {
    res = await fetch(`${url}/rest/v1/feedback`, {
      method: "POST",
      headers: {
        apikey: key,
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
        Prefer: "return=minimal",
      },
      body: JSON.stringify(check.row),
      signal: AbortSignal.timeout(8000),
    });
  } catch (e) {
    console.error("feedback: supabase request failed", e instanceof Error ? e.name : "unknown");
    return NextResponse.json({ code: "server_error" }, { status: 502 });
  }
  if (!res.ok) {
    // 404: the table isn't there yet (supabase/migrations/20261207000000_feedback.sql not applied).
    console.error("feedback: supabase insert failed, status", res.status);
    return NextResponse.json({ code: res.status === 404 ? "not_open" : "server_error" }, { status: 502 });
  }
  return NextResponse.json({ ok: true });
}
