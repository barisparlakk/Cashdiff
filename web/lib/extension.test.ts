import { test } from "node:test";
import assert from "node:assert/strict";
import { askExtension, handoffAction, parseSignInCode, parseStatus, type ChromeRuntime } from "./extension.ts";

test("handoffAction signs in whichever side is signed out, and never replaces an account", () => {
  const signedIn = { signedIn: true, email: "a@b.co" };
  const signedOut = { signedIn: false, email: null };
  assert.equal(handoffAction(false, signedIn), "pull"); // dashboard signs in with the extension's account
  assert.equal(handoffAction(true, signedOut), "push"); // extension signs in with the dashboard's account
  assert.equal(handoffAction(true, signedIn), "none");
  assert.equal(handoffAction(false, signedOut), "none");
  assert.equal(handoffAction(true, null), "none"); // no extension
});

/** A fake chrome.runtime that answers with `reply` (or never, or with an error). */
function fakeRuntime(reply: unknown, opts: { never?: boolean; error?: string } = {}) {
  const sent: unknown[] = [];
  const runtime: ChromeRuntime = {
    lastError: undefined,
    sendMessage(_id, message, callback) {
      sent.push(message);
      if (opts.never) return;
      runtime.lastError = opts.error ? { message: opts.error } : undefined;
      callback(reply);
      runtime.lastError = undefined;
    },
  };
  return { runtime, sent };
}

test("askExtension returns the extension's answer", async () => {
  const { runtime, sent } = fakeRuntime({ signedIn: true });
  assert.deepEqual(await askExtension({ type: "cashdiff/status" }, { id: "abc", runtime }), { signedIn: true });
  assert.deepEqual(sent, [{ type: "cashdiff/status" }]);
});

test("askExtension gives null without an extension ID or a chrome runtime, and sends nothing", async () => {
  const { runtime, sent } = fakeRuntime({ signedIn: true });
  assert.equal(await askExtension({ type: "cashdiff/status" }, { id: null, runtime }), null);
  assert.equal(await askExtension({ type: "cashdiff/status" }, { id: "abc", runtime: null }), null);
  assert.equal(sent.length, 0);
});

test("askExtension gives null when the extension isn't installed (lastError)", async () => {
  const { runtime } = fakeRuntime(undefined, { error: "Could not establish connection. Receiving end does not exist." });
  assert.equal(await askExtension({ type: "cashdiff/status" }, { id: "abc", runtime }), null);
});

test("askExtension gives up after the timeout", async () => {
  const { runtime } = fakeRuntime(null, { never: true });
  assert.equal(await askExtension({ type: "cashdiff/status" }, { id: "abc", runtime, timeoutMs: 20 }), null);
});

test("parseStatus accepts only a well-formed status", () => {
  assert.deepEqual(parseStatus({ signedIn: true, email: "a@b.co" }), { signedIn: true, email: "a@b.co" });
  assert.deepEqual(parseStatus({ signedIn: false }), { signedIn: false, email: null });
  assert.equal(parseStatus(null), null);
  assert.equal(parseStatus({ signedIn: "yes" }), null);
});

test("parseSignInCode accepts an email and a 6-10 digit code only", () => {
  assert.deepEqual(parseSignInCode({ email: "a@b.co", code: "12345678" }), { email: "a@b.co", code: "12345678" });
  assert.equal(parseSignInCode({ email: "a@b.co", code: "12ab" }), null);
  assert.equal(parseSignInCode({ email: "nope", code: "123456" }), null);
  assert.equal(parseSignInCode({ error: "not_signed_in" }), null);
  assert.equal(parseSignInCode(undefined), null);
});
