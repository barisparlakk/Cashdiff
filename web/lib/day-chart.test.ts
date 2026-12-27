import { test } from "node:test";
import assert from "node:assert/strict";
import { exampleReceipt } from "../app/home-config.ts";
import {
  BRIEF_DAY,
  chartAmounts,
  dayAtProgress,
  DAYS,
  FOUND_DAY,
  formatTestUsdc,
  MILESTONES,
  PAID_DAY,
  scrollAtStep,
  stateOn,
  stepAt,
} from "../app/home/day.ts";
import { homeCopy } from "../app/home/home-copy.ts";
import { clamp01 } from "./motion.ts";

test("chartAmounts derives test USDC payout from exampleReceipt separately from diff in TR and EN", () => {
  const trReceipt = exampleReceipt("tr");
  const tr = chartAmounts("tr");
  assert.equal(tr.diff, "₺150,00");
  assert.equal(tr.payoutMicro, trReceipt.payout);
  assert.equal(tr.payout, formatTestUsdc(trReceipt.payout, "tr"));
  assert.equal(tr.payout, "2,96 test USDC");
  assert.notEqual(tr.diff, tr.payout);

  const enReceipt = exampleReceipt("en");
  const en = chartAmounts("en");
  assert.equal(en.diff, "$2.96");
  assert.equal(en.payoutMicro, enReceipt.payout);
  assert.equal(en.payout, formatTestUsdc(enReceipt.payout, "en"));
  assert.equal(en.payout, "2.96 test USDC");
  assert.notEqual(en.diff, en.payout);
});

test("milestones cover D6 brief, D14 lower, D15 paid, D30 end and round-trip through scrollAtStep", () => {
  assert.deepEqual(
    MILESTONES.map((m) => [m.key, m.day, m.step]),
    [
      ["brief", BRIEF_DAY, stepAt(BRIEF_DAY)],
      ["found", FOUND_DAY, stepAt(FOUND_DAY)],
      ["paid", PAID_DAY, stepAt(PAID_DAY)],
      ["done", DAYS, stepAt(DAYS)],
    ],
  );

  for (const m of MILESTONES) {
    assert.equal(stateOn(m.day), m.key);
    for (const pin of [784, 1530]) {
      const top = scrollAtStep(m.step, 1200, pin);
      const day = Math.round(dayAtProgress(clamp01((top - 1200) / pin)) * 100) / 100;
      assert.equal(stepAt(day), m.step, `${m.key} at pin ${pin}`);
      assert.equal(stateOn(day), m.key, `${m.key} state at pin ${pin}`);
    }
  }
});

test("milestone labels and paid-state readout labels exist in both TR and EN", () => {
  for (const lang of ["tr", "en"] as const) {
    const d = homeCopy[lang].day;
    assert.equal(homeCopy[lang].stepSummary.length, 3);
    assert.ok(d.diffLabel && d.payoutLabel && d.milestonesLabel);
    for (const m of MILESTONES) {
      assert.ok(d.milestones[m.key].length > 0, `${lang}.${m.key}`);
    }
    assert.match(d.states.paid.text, /test USDC/);
  }
});
