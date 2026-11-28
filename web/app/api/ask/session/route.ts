import { createRateLimiter, handleAskSession } from "@/lib/ask-session";

// POST /api/ask/session: a short-lived signed URL for the "Ask CashDiff" voice agent (issue #64).
// ELEVENLABS_API_KEY and ELEVENLABS_AGENT_ID are server-only (never NEXT_PUBLIC_).
const limiter = createRateLimiter(5, 10 * 60_000); // 5 starts per shopper per 10 minutes

export async function POST(req: Request) {
  return handleAskSession(req, {
    supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL,
    anonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    elevenKey: process.env.ELEVENLABS_API_KEY,
    agentId: process.env.ELEVENLABS_AGENT_ID,
    fetch,
    limiter,
  });
}
