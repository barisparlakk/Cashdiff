import { NextResponse } from "next/server";
import { isBotFill } from "@/lib/waitlist";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Adds an email to the Supabase `waitlist` table (docs/INTERFACES.md section 6).
// RLS lets the anon key insert only, so no service key is needed here.
export async function POST(req: Request) {
  let body: { email?: unknown; consent?: unknown; website?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request.", code: "invalid_request" }, { status: 400 });
  }

  if (isBotFill(body)) return NextResponse.json({ ok: true }); // the bot field: drop it quietly

  const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  if (email.length > 254 || !EMAIL_RE.test(email)) {
    return NextResponse.json({ error: "Please enter a valid email address.", code: "invalid_email" }, { status: 400 });
  }
  if (body.consent !== true) {
    return NextResponse.json({ error: "Please tick the box to continue.", code: "consent_required" }, { status: 400 });
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) {
    console.error("waitlist: NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY is not set");
    return NextResponse.json({ error: "The waitlist isn't open yet. Please try again soon.", code: "not_open" }, { status: 503 });
  }

  let res: Response;
  try {
    res = await fetch(`${url}/rest/v1/waitlist`, {
      method: "POST",
      headers: {
        apikey: key,
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
        Prefer: "return=minimal",
      },
      body: JSON.stringify({ email }),
      signal: AbortSignal.timeout(8000),
    });
  } catch (e) {
    console.error("waitlist: supabase request failed", e instanceof Error ? e.name : "unknown");
    return NextResponse.json({ error: "Something went wrong. Please try again.", code: "server_error" }, { status: 502 });
  }

  // 409 = this email is already on the list. Answer the same way, so the form
  // can't be used to check whether someone signed up.
  if (!res.ok && res.status !== 409) {
    console.error("waitlist: supabase insert failed, status", res.status);
    return NextResponse.json({ error: "Something went wrong. Please try again.", code: "server_error" }, { status: 502 });
  }
  return NextResponse.json({ ok: true });
}
