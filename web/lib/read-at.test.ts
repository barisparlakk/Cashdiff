import { test } from "node:test";
import assert from "node:assert/strict";
import { formatReadAt } from "./read-at.ts";
import { poolCopy } from "../app/[lang]/pool/copy.ts";

test("formatReadAt formats date, 24h Istanbul time and UTC+3 label in TR and EN", () => {
  assert.equal(formatReadAt("2026-11-20T11:05:00.000Z", "tr"), "20 Kas 14:05 UTC+3");
  assert.equal(formatReadAt("2026-11-20T11:05:00.000Z", "en"), "20 Nov 14:05 UTC+3");
});

test("formatReadAt handles UTC+3 midnight date rollover with 00:xx (never 24:xx)", () => {
  // 21:05 UTC is 00:05 the next day in Europe/Istanbul (permanent UTC+3).
  assert.equal(formatReadAt("2026-12-26T21:05:00.000Z", "tr"), "27 Ara 00:05 UTC+3");
  assert.equal(formatReadAt("2026-12-26T21:05:00.000Z", "en"), "27 Dec 00:05 UTC+3");
  assert.equal(formatReadAt("2026-07-15T18:45:00.000Z", "tr"), "15 Tem 21:45 UTC+3");
  assert.equal(formatReadAt("2026-07-15T18:45:00.000Z", "en"), "15 Jul 21:45 UTC+3");
});

test("formatReadAt returns empty string on invalid ISO input", () => {
  assert.equal(formatReadAt("not-a-date", "tr"), "");
  assert.equal(formatReadAt("", "en"), "");
});

test("pool page last-read copy carries the formatted date and UTC+3 label", () => {
  const iso = "2026-12-27T00:05:00.000Z";
  assert.equal(poolCopy.tr.readAt(formatReadAt(iso, "tr")), "Devnet’ten 27 Ara 03:05 UTC+3 itibarıyla okundu.");
  assert.equal(poolCopy.en.readAt(formatReadAt(iso, "en")), "Devnet data as of 27 Dec 03:05 UTC+3.");
});
