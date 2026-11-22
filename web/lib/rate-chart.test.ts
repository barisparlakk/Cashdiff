import { test } from "node:test";
import assert from "node:assert/strict";
import { rateChart, type RatePoint } from "./rate-chart.ts";

const p = (at: string, kurus: number, posted = false): RatePoint => ({ at, kurus, posted });

test("rateChart is null without readings", () => {
  assert.equal(rateChart([]), null);
});

test("rateChart spans the box from the first reading to the last, in time order", () => {
  const c = rateChart([p("2026-11-21T18:00:00Z", 5_080), p("2026-11-21T16:00:00Z", 5_070), p("2026-11-21T17:00:00Z", 5_075)], 600, 160)!;
  assert.ok(c.line.startsWith("M0 "), c.line);
  assert.ok(/L600 [\d.]+$/.test(c.line), c.line);
  assert.equal(c.lo, 5_070);
  assert.equal(c.hi, 5_080);
  assert.equal(c.from, "2026-11-21T16:00:00Z");
  assert.equal(c.latest.kurus, 5_080);
});

test("a calm rate stays flat: the y range covers at least 1% of the rate", () => {
  const c = rateChart([p("2026-11-21T16:00:00Z", 5_070), p("2026-11-21T17:00:00Z", 5_075)], 600, 160)!;
  // 5 kuruş on a ~5,072 rate is 0.1%: both points stay close to the middle.
  for (const k of [5_070, 5_075]) assert.ok(Math.abs(c.y(k) - 80) < 16, `y(${k}) = ${c.y(k)}`);
  assert.ok(c.axisHi - c.axisLo >= 5_072 * 0.01);
});

test("a higher rate is drawn higher (smaller y)", () => {
  const c = rateChart([p("2026-11-21T16:00:00Z", 5_000), p("2026-11-21T17:00:00Z", 5_200)], 600, 160)!;
  assert.ok(c.y(5_200) < c.y(5_000));
});

test("posted readings are marked where the line is", () => {
  const c = rateChart([p("2026-11-21T16:00:00Z", 5_070), p("2026-11-21T17:00:00Z", 5_080, true)], 600, 160)!;
  assert.equal(c.posted.length, 1);
  assert.equal(c.posted[0].x, 600);
  assert.equal(c.posted[0].y, c.y(5_080));
});

test("the axis also covers extra values, like the pool's own rate", () => {
  const c = rateChart([p("2026-11-21T16:00:00Z", 5_070), p("2026-11-21T17:00:00Z", 5_075)], 600, 160, [4_800])!;
  assert.ok(c.axisLo < 4_800, `axisLo ${c.axisLo}`);
  assert.ok(c.y(4_800) <= 160 && c.y(4_800) >= 0);
  assert.equal(c.lo, 5_070); // the readings' own range is unchanged
});

test("a single reading sits in the middle", () => {
  const c = rateChart([p("2026-11-21T16:00:00Z", 5_070)], 600, 160)!;
  assert.ok(c.line.startsWith("M300 "), c.line);
});
