import { test } from "node:test";
import assert from "node:assert/strict";
import { DAYS, dayAtProgress, FOUND_DAY, PAID_DAY, progressAtDay, scrollAtStep, STEPS, stepAt } from "../app/home/day.ts";
import { clamp01 } from "./motion.ts";

test("the day never goes back, and rests only at both ends", () => {
  assert.equal(dayAtProgress(0), 0);
  assert.equal(dayAtProgress(0.06), 0);
  assert.equal(dayAtProgress(0.94), DAYS);
  assert.equal(dayAtProgress(1), DAYS);
  assert.equal(dayAtProgress(-1), 0);
  assert.equal(dayAtProgress(2), DAYS);
  let last = 0;
  for (let i = 0; i <= 1000; i++) {
    const p = i / 1000;
    const day = dayAtProgress(p);
    assert.ok(day >= last, `back at ${p}`);
    if (p > 0.061 && p <= 0.94) assert.ok(day > last, `stopped at ${p}`);
    last = day;
  }
});

test("the payout days get more scrolling than the others", () => {
  const width = (from: number) => progressAtDay(from + 1) - progressAtDay(from);
  assert.ok(width(FOUND_DAY) > 4 * width(2));
  assert.ok(width(PAID_DAY) > 4 * width(2));
});

test("progressAtDay is the way back", () => {
  for (let day = 0; day <= DAYS; day += 0.25)
    assert.ok(Math.abs(dayAtProgress(progressAtDay(day)) - day) < 1e-9, `day ${day}`);
});

test("every slider step lands on itself, on short and long pins", () => {
  // 140svh at 560px high, 140svh at 812, 170svh at 900; a track that starts between two pixels.
  for (const pin of [784, 1136.8, 1530])
    for (const start of [0, 4321.37])
      for (let step = 0; step <= STEPS; step++) {
        const top = scrollAtStep(step, start, pin);
        // A browser may keep the position up to half a pixel short.
        for (const at of [top, top - 0.5]) {
          const day = Math.round(dayAtProgress(clamp01((at - start) / pin)) * 100) / 100;
          assert.equal(stepAt(day), step, `pin ${pin}, start ${start}, step ${step}: day ${day}`);
        }
      }
});
