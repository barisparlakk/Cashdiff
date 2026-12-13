// Run with `npm test` (node --test; Node 24 strips the types).
import { test } from "node:test";
import assert from "node:assert/strict";
import { isBotFill } from "./waitlist.ts";

test("a filled hidden field marks a bot", () => {
  assert.equal(isBotFill({ email: "a@b.co", website: "http://spam.example" }), true);
});

test("empty, blank, missing or odd values pass", () => {
  assert.equal(isBotFill({ website: "" }), false);
  assert.equal(isBotFill({ website: "  " }), false);
  assert.equal(isBotFill({ email: "a@b.co" }), false);
  assert.equal(isBotFill({ website: 5 }), false);
  assert.equal(isBotFill(null), false);
});
