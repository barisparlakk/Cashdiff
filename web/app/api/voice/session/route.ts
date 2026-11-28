import { createClient } from "@supabase/supabase-js";
import { voiceSession } from "@/lib/voice-session";

export async function POST(req: Request) {
  const env = {
    ELEVENLABS_API_KEY: process.env.ELEVENLABS_API_KEY,
    ELEVENLABS_AGENT_ID: process.env.ELEVENLABS_AGENT_ID,
  };
  return voiceSession(req, env, async (token) => {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!url || !key) return { data: { user: null }, error: null };
    return createClient(url, key).auth.getUser(token);
  }, fetch);
}
