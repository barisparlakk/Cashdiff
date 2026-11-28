// "Ask CashDiff" session start (issue #64): checks the shopper's Supabase session, rate-limits,
// then asks ElevenLabs for a short-lived signed URL for our private agent. The ElevenLabs key
// stays on the server. Network calls are injected so this is testable (lib/ask-session.test.ts).

export type AskSessionDeps = {
  supabaseUrl?: string;
  anonKey?: string;
  elevenKey?: string;
  agentId?: string;
  fetch: typeof fetch;
  /** Returns 0 when allowed, else the seconds to wait. */
  limiter: (userId: string) => number;
};

const ELEVENLABS = "https://api.elevenlabs.io/v1/convai/conversation/get-signed-url";
const NO_STORE = { "Cache-Control": "no-store" };
const json = (status: number, body: unknown, headers: Record<string, string> = {}) =>
  Response.json(body, { status, headers: { ...NO_STORE, ...headers } });

export async function handleAskSession(req: Request, deps: AskSessionDeps): Promise<Response> {
  const { supabaseUrl, anonKey, elevenKey, agentId } = deps;
  if (!supabaseUrl || !anonKey || !elevenKey || !agentId) {
    return json(503, { code: "not_configured" });
  }

  // 1. Who is asking? Supabase checks the shopper's own access token.
  const token = req.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!token) return json(401, { code: "not_signed_in" });
  let userId: unknown;
  try {
    const res = await deps.fetch(`${supabaseUrl}/auth/v1/user`, {
      headers: { apikey: anonKey, Authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(5_000),
    });
    if (!res.ok) return json(401, { code: "not_signed_in" });
    userId = (await res.json())?.id;
  } catch {
    return json(502, { code: "auth_unavailable" });
  }
  if (typeof userId !== "string") return json(401, { code: "not_signed_in" });

  // 2. Best effort: a few starts per shopper (per server instance; the agent's maximum
  //    duration and the key's credit limit are the real caps).
  const wait = deps.limiter(userId);
  if (wait > 0) return json(429, { code: "too_many_sessions" }, { "Retry-After": String(wait) });

  // 3. A signed URL for the private agent.
  try {
    const res = await deps.fetch(`${ELEVENLABS}?agent_id=${encodeURIComponent(agentId)}`, {
      headers: { "xi-api-key": elevenKey },
      signal: AbortSignal.timeout(8_000),
    });
    if (!res.ok) {
      console.error("ask session: ElevenLabs answered", res.status);
      return json(502, { code: "voice_unavailable" });
    }
    const signedUrl = (await res.json())?.signed_url;
    if (typeof signedUrl !== "string" || !signedUrl.startsWith("wss://")) {
      console.error("ask session: unexpected ElevenLabs answer");
      return json(502, { code: "voice_unavailable" });
    }
    return json(200, { signedUrl });
  } catch (e) {
    console.error("ask session: ElevenLabs request failed", (e as Error).name);
    return json(502, { code: "voice_unavailable" });
  }
}

/** At most `limit` starts per user per window. Returns 0, or the seconds until the next slot. */
export function createRateLimiter(limit: number, windowMs: number, now: () => number = Date.now) {
  const starts = new Map<string, number[]>();
  return (userId: string): number => {
    const t = now();
    const recent = (starts.get(userId) ?? []).filter((s) => t - s < windowMs);
    if (recent.length >= limit) {
      starts.set(userId, recent);
      return Math.max(1, Math.ceil((recent[0] + windowMs - t) / 1000));
    }
    recent.push(t);
    starts.set(userId, recent);
    return 0;
  };
}
