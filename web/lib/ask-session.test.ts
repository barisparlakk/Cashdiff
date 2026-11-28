import { test } from "node:test";
import assert from "node:assert/strict";
import { createRateLimiter, handleAskSession, type AskSessionDeps } from "./ask-session.ts";

const SIGNED = "wss://api.elevenlabs.io/v1/convai/conversation?agent_id=a&conversation_signature=s";

function deps(over: Partial<AskSessionDeps> = {}, calls: string[] = []): AskSessionDeps {
  return {
    supabaseUrl: "https://db.example",
    anonKey: "anon",
    elevenKey: "xi-key",
    agentId: "agent-1",
    limiter: createRateLimiter(5, 600_000, () => 0),
    fetch: (async (url: string | URL, init?: RequestInit) => {
      const u = String(url);
      calls.push(u);
      if (u.startsWith("https://db.example/auth/v1/user")) {
        const auth = new Headers(init?.headers).get("authorization");
        return auth === "Bearer good" ? Response.json({ id: "user-1" }) : new Response("no", { status: 401 });
      }
      if (u.includes("get-signed-url")) {
        if (new Headers(init?.headers).get("xi-api-key") !== "xi-key") return new Response("bad key", { status: 401 });
        return Response.json({ signed_url: SIGNED });
      }
      return new Response("?", { status: 404 });
    }) as typeof fetch,
    ...over,
  };
}

const post = (token?: string) =>
  new Request("http://localhost/api/ask/session", {
    method: "POST",
    headers: token ? { authorization: `Bearer ${token}` } : {},
  });

test("a signed-in shopper gets a short-lived signed URL, never cached", async () => {
  const calls: string[] = [];
  const res = await handleAskSession(post("good"), deps({}, calls));
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { signedUrl: SIGNED });
  assert.match(res.headers.get("cache-control") ?? "", /no-store/);
  assert.ok(calls.some((u) => u.includes("get-signed-url?agent_id=agent-1")));
});

test("no session or a bad session can't start a conversation, and ElevenLabs isn't called", async () => {
  for (const token of [undefined, "bad"]) {
    const calls: string[] = [];
    const res = await handleAskSession(post(token), deps({}, calls));
    assert.equal(res.status, 401);
    assert.ok(!calls.some((u) => u.includes("elevenlabs")));
  }
});

test("unconfigured voice answers 503 so the dashboard can hide it", async () => {
  const res = await handleAskSession(post("good"), deps({ elevenKey: undefined }));
  assert.equal(res.status, 503);
  assert.equal((await res.json()).code, "not_configured");
});

test("session starts are rate-limited per shopper", async () => {
  const d = deps({ limiter: createRateLimiter(2, 600_000, () => 0) });
  assert.equal((await handleAskSession(post("good"), d)).status, 200);
  assert.equal((await handleAskSession(post("good"), d)).status, 200);
  const third = await handleAskSession(post("good"), d);
  assert.equal(third.status, 429);
  assert.ok(Number(third.headers.get("retry-after")) > 0);
});

test("an ElevenLabs failure or an unexpected answer is a 502, not a bad URL", async () => {
  const failing = deps({
    fetch: (async (url: string | URL) =>
      String(url).includes("auth/v1/user") ? Response.json({ id: "user-1" }) : new Response("down", { status: 500 })) as typeof fetch,
  });
  assert.equal((await handleAskSession(post("good"), failing)).status, 502);

  const odd = deps({
    fetch: (async (url: string | URL) =>
      String(url).includes("auth/v1/user")
        ? Response.json({ id: "user-1" })
        : Response.json({ signed_url: "http://not-a-websocket" })) as typeof fetch,
  });
  assert.equal((await handleAskSession(post("good"), odd)).status, 502);
});

test("the rate limiter frees a slot once the window has passed", () => {
  let t = 0;
  const limiter = createRateLimiter(1, 1_000, () => t);
  assert.equal(limiter("u"), 0);
  assert.ok(limiter("u") > 0);
  t = 1_001;
  assert.equal(limiter("u"), 0);
  assert.equal(limiter("other"), 0);
});
