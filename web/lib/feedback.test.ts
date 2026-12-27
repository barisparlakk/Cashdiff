import { test } from "node:test";
import assert from "node:assert/strict";
import { charCount, checkFeedback, FEEDBACK_KINDS, MAX_MESSAGE, MIN_MESSAGE } from "./feedback.ts";

test("feedback: a valid message, with or without an email", () => {
  assert.deepEqual(FEEDBACK_KINDS, ["idea", "bug", "question", "pilot"]);
  assert.deepEqual(checkFeedback({ kind: "idea", message: "  Trendyol desteği gelsin  ", lang: "tr" }), {
    ok: true,
    row: { kind: "idea", message: "Trendyol desteği gelsin", email: null, lang: "tr" },
  });
  const withEmail = checkFeedback({ kind: "bug", message: "The chart is empty", email: " Me@Example.com ", lang: "en" });
  assert.deepEqual(withEmail, { ok: true, row: { kind: "bug", message: "The chart is empty", email: "me@example.com", lang: "en" } });
  // Anything but "en" is Turkish, the site's default.
  assert.equal((checkFeedback({ kind: "question", message: "Ne zaman?", lang: "de" }) as { row: { lang: string } }).row.lang, "tr");
});

test("feedback: pilot kind is accepted with optional email", () => {
  assert.deepEqual(checkFeedback({ kind: "pilot", message: "  Elektronik kategorisinde pilot görüşelim  ", email: "   ", lang: "tr" }), {
    ok: true,
    row: { kind: "pilot", message: "Elektronik kategorisinde pilot görüşelim", email: null, lang: "tr" },
  });
  assert.deepEqual(
    checkFeedback({ kind: "pilot", message: "Interested in a 30-day pilot", email: " Pilot@Store.Example ", lang: "en" }),
    {
      ok: true,
      row: { kind: "pilot", message: "Interested in a 30-day pilot", email: "pilot@store.example", lang: "en" },
    },
  );
  assert.equal((checkFeedback({ kind: "pilot", message: "Pilot sorusu" }) as { row: { lang: string } }).row.lang, "tr");
});

test("feedback: refused input", () => {
  assert.deepEqual(checkFeedback(null), { ok: false, code: "invalid_request" });
  assert.deepEqual(checkFeedback("hi"), { ok: false, code: "invalid_request" });
  assert.deepEqual(checkFeedback({ kind: "spam", message: "hello there" }), { ok: false, code: "bad_kind" });
  assert.deepEqual(checkFeedback({ kind: "PILOT", message: "hello there" }), { ok: false, code: "bad_kind" });
  assert.deepEqual(checkFeedback({ kind: "", message: "hello there" }), { ok: false, code: "bad_kind" });
  assert.deepEqual(checkFeedback({ message: "hello there" }), { ok: false, code: "bad_kind" });
  assert.deepEqual(checkFeedback({ kind: 123, message: "hello there" }), { ok: false, code: "bad_kind" });
  assert.deepEqual(checkFeedback({ kind: "idea", message: "  hi  " }), { ok: false, code: "too_short" });
  assert.deepEqual(checkFeedback({ kind: "pilot", message: "x".repeat(MIN_MESSAGE - 1) }), { ok: false, code: "too_short" });
  assert.equal(checkFeedback({ kind: "pilot", message: "x".repeat(MIN_MESSAGE) }).ok, true);
  assert.deepEqual(checkFeedback({ kind: "idea", message: "x".repeat(MAX_MESSAGE + 1) }), { ok: false, code: "too_long" });
  assert.deepEqual(checkFeedback({ kind: "pilot", message: "x".repeat(MAX_MESSAGE + 1) }), { ok: false, code: "too_long" });
  assert.deepEqual(checkFeedback({ kind: "idea", message: "hello there", email: "not-an-email" }), { ok: false, code: "invalid_email" });
  assert.deepEqual(checkFeedback({ kind: "pilot", message: "hello there", email: `${"a".repeat(245)}@example.com` }), {
    ok: false,
    code: "invalid_email",
  });
});

test("feedback: the hidden field catches bots without telling them", () => {
  assert.deepEqual(checkFeedback({ kind: "idea", message: "buy cheap stuff", website: "spam.example" }), { ok: true, row: null });
  assert.deepEqual(checkFeedback({ kind: "pilot", message: "x", website: "bot.example" }), { ok: true, row: null });
  // An empty or whitespace-only hidden field is what a person sends.
  assert.equal((checkFeedback({ kind: "idea", message: "hello there", website: "" }) as { row: unknown }).row !== null, true);
  assert.equal((checkFeedback({ kind: "pilot", message: "hello there", website: "   " }) as { row: unknown }).row !== null, true);
});

test("feedback: length counts characters, not UTF-16 units", () => {
  assert.equal(charCount("ğüş"), 3);
  assert.equal(charCount("👍👍"), 2);
  // 2000 emoji fit even though they're 4000 UTF-16 units.
  assert.equal(checkFeedback({ kind: "idea", message: "👍".repeat(MAX_MESSAGE) }).ok, true);
  assert.deepEqual(checkFeedback({ kind: "pilot", message: "👍".repeat(MAX_MESSAGE + 1) }), { ok: false, code: "too_long" });
});
