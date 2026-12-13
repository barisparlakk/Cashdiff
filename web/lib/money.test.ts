import { test } from "node:test";
import assert from "node:assert/strict";
import { estimatePayout, formatDateTime, formatPrice, formatUsdCents, formatWhen, kurusToUsdCents } from "./money.ts";

test("estimatePayout converts at the rate it's given, rounds down and caps", () => {
  // 89 TL at 50.75 TL/USDC = 1.753694... USDC (the program floors to micro-USDC).
  assert.equal(estimatePayout(8_900, 5_000_000, 5_075), 1_753_694);
  // The same drop at the old fixed 48 TL was about 6% more.
  assert.equal(estimatePayout(8_900, 5_000_000, 4_800), 1_854_166);
  assert.equal(estimatePayout(100_000, 5_000_000, 5_075), 5_000_000);
  assert.equal(estimatePayout(0, 5_000_000, 5_075), 0);
});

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

test("formatDateTime always has the date, today too", () => {
  assert.equal(formatDateTime(at(19, 9, 0), "tr"), "19 Kas 09:00");
  assert.equal(formatDateTime(at(19, 9, 0), "en"), "19 Nov 09:00");
});

test("formatPrice shows lira in Turkish and US dollars ($) in English at the given rate", () => {
  assert.equal(formatPrice(129_900, "tr", 5_075), "₺1.299,00");
  assert.equal(formatPrice(129_900, "tr", 4_800), "₺1.299,00");
  assert.equal(formatPrice(129_900, "en", 5_075), "$25.60");
  assert.equal(formatPrice(114_900, "en", 5_075), "$22.64");
  assert.equal(formatPrice(129_900, "en", 4_800), "$27.06");
  assert.doesNotMatch(formatPrice(129_900, "en", 5_075), /US\$/);

  // Rounded-cent subtraction matches the displayed paid and basis lines exactly.
  const paidCents = kurusToUsdCents(129_900, 5_075);
  const basisCents = kurusToUsdCents(114_900, 5_075);
  assert.equal(formatUsdCents(paidCents - basisCents), "$2.96");
});
