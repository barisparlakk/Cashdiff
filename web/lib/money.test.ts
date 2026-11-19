import { test } from "node:test";
import assert from "node:assert/strict";
import { formatWhen } from "./money.ts";

// Local times, so the test passes in any time zone.
const at = (day: number, h: number, m: number) => new Date(2026, 10, day, h, m).toISOString();
const now = new Date(2026, 10, 19, 9, 0).getTime();

test("formatWhen shows only the time today", () => {
  assert.equal(formatWhen(at(19, 14, 5), "tr", now), "14:05");
  assert.equal(formatWhen(at(19, 14, 5), "en", now), "14:05");
});

test("formatWhen adds the date on another day", () => {
  assert.equal(formatWhen(at(20, 14, 5), "tr", now), "20 Kas 14:05");
  assert.equal(formatWhen(at(20, 14, 5), "en", now), "20 Nov 14:05");
});
