// Run with `npm test` (node --test; Node 24 strips the types).
import { test } from "node:test";
import assert from "node:assert/strict";
import { langSwitchTarget } from "../app/i18n-copy.ts";

test("a prefixed URL moves to the other prefix and keeps query and hash", () => {
  assert.equal(langSwitchTarget("/tr/faq", "", "#feedback", "en"), "/en/faq#feedback");
  assert.equal(langSwitchTarget("/en/pool", "?a=1", "#x", "tr"), "/tr/pool?a=1#x");
  assert.equal(langSwitchTarget("/tr", "", "", "en"), "/en");
  assert.equal(langSwitchTarget("/en/", "", "", "tr"), "/tr/");
});

test("unprefixed URLs, look-alike paths and the same language reload", () => {
  assert.equal(langSwitchTarget("/faq", "", "", "en"), null);
  assert.equal(langSwitchTarget("/", "", "", "tr"), null);
  assert.equal(langSwitchTarget("/english", "", "", "tr"), null);
  assert.equal(langSwitchTarget("/tr/faq", "", "", "tr"), null);
});
