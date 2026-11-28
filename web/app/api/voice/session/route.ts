import { createRateLimiter, handleVoiceSession } from "@/lib/voice-session";

// POST /api/voice/session: an ElevenLabs conversation token for Ask CashDiff (docs/INTERFACES.md
// §14). ELEVENLABS_API_KEY and ELEVENLABS_AGENT_ID are server-only (never NEXT_PUBLIC_).
const limiter = createRateLimiter(5, 10 * 60_000); // extra guard: 5 starts per shopper per 10 min

export async function POST(req: Request) {
  return handleVoiceSession(req, {
    supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL,
    anonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    elevenKey: process.env.ELEVENLABS_API_KEY,
    agentId: process.env.ELEVENLABS_AGENT_ID,
    fetch,
    limiter,
  });
}
