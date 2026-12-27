// The example purchase behind the 30-day chart. Time moves in half days; the prices are the
// site's example amounts, and the states follow the payout rules.

import { formatTry, formatUsdc } from "../../lib/money.ts";
import { clamp01 } from "../../lib/motion.ts";
import {
  EXAMPLE,
  EXAMPLE_BRIEF_DROP,
  EXAMPLE_LATER_DROP,
  EXAMPLE_USD_TRY,
  exampleReceipt,
  formatUsdExample,
} from "../home-config.ts";

type Lang = "tr" | "en";

export const DAYS = 30;
/** The range input counts half days. */
export const STEPS = DAYS * 2;
/** Where the chart stops after playing once: day 18, a few days after the payout. */
export const REST_STEP = 36;

/** The brief overnight drop, the first lasting drop, and the second check that confirms it. */
export const BRIEF_DAY = 6;
export const FOUND_DAY = 14;
export const PAID_DAY = 15;

// Scroll motion: which day each point of the pin shows. It rests on both ends and slows down
// around the payout, so that "found" (day 14) and "paid" (day 15) can be read.
const PACE: [number, number][] = [
  [0, 0],
  [0.06, 0],
  [0.38, FOUND_DAY],
  [0.51, PAID_DAY],
  [0.62, PAID_DAY + 1],
  [0.94, DAYS],
  [1, DAYS],
];

/** The day, not rounded, for the pin's progress from 0 to 1. */
export function dayAtProgress(p: number) {
  const at = clamp01(p);
  const i = PACE.findIndex(([end], n) => n > 0 && at <= end);
  const [p0, d0] = PACE[i - 1];
  const [p1, d1] = PACE[i];
  return d0 + ((at - p0) / (p1 - p0)) * (d1 - d0);
}

/** The way back. For day 0 and day 30 it is the point where the rest begins or ends. */
export function progressAtDay(day: number) {
  if (day <= 0) return PACE[1][0];
  const i = PACE.findIndex(([, d]) => day <= d);
  if (i < 0) return PACE[PACE.length - 2][0];
  const [p0, d0] = PACE[i - 1];
  const [p1, d1] = PACE[i];
  return p0 + ((day - d0) / (d1 - d0)) * (p1 - p0);
}

/** The slider's half-day step for a day: the last one reached. */
export const stepAt = (day: number) => Math.floor(day * 2 + 1e-6);

/**
 * Where to scroll so that the pin shows a slider step: `start` is the page position where the pin
 * begins, `pin` its length. One pixel past the exact spot, so rounding can't fall back a step.
 */
export const scrollAtStep = (step: number, start: number, pin: number) =>
  Math.ceil(start + progressAtDay(step / 2) * pin) + 1;

export type DayState = "watching" | "brief" | "found" | "paid" | "done";

export type MilestoneKey = "brief" | "found" | "paid" | "done";

export type Milestone = {
  key: MilestoneKey;
  day: number;
  step: number;
};

/** Interactive jump points along the 30-day timeline. */
export const MILESTONES: readonly Milestone[] = [
  { key: "brief", day: BRIEF_DAY, step: stepAt(BRIEF_DAY) },
  { key: "found", day: FOUND_DAY, step: stepAt(FOUND_DAY) },
  { key: "paid", day: PAID_DAY, step: stepAt(PAID_DAY) },
  { key: "done", day: DAYS, step: stepAt(DAYS) },
];

export type Price = "paid" | "brief" | "low" | "later";

/** Heights on the chart, in kuruş. */
export const PRICE_KURUS: Record<Price, number> = {
  paid: EXAMPLE.paid,
  brief: EXAMPLE_BRIEF_DROP,
  low: EXAMPLE.qualifying,
  later: EXAMPLE_LATER_DROP,
};

export function priceOn(day: number): Price {
  if (day >= BRIEF_DAY && day < BRIEF_DAY + 0.5) return "brief";
  if (day < FOUND_DAY) return "paid";
  return day < 22 ? "low" : "later";
}

export function stateOn(day: number): DayState {
  if (day >= BRIEF_DAY && day < BRIEF_DAY + 1) return "brief";
  if (day < FOUND_DAY) return "watching";
  if (day < PAID_DAY) return "found";
  return day < 22 ? "paid" : "done";
}

/** micro-USDC → "2,96 test USDC" (tr) or "2.96 test USDC" (en) */
export const formatTestUsdc = (micro: number, lang: Lang) =>
  formatUsdc(micro, lang).replace(/ USDC$/, " test USDC");

/** The amounts as the chart prints them: lira in Turkish, dollars in English, payout in test USDC. */
export function chartAmounts(lang: Lang) {
  const receipt = exampleReceipt(lang);
  const other = (kurus: number) =>
    lang === "tr" ? formatTry(kurus, lang) : formatUsdExample(Math.round(kurus / EXAMPLE_USD_TRY));
  return {
    price: {
      paid: receipt.paid,
      brief: other(EXAMPLE_BRIEF_DROP),
      low: receipt.qualifying,
      later: other(EXAMPLE_LATER_DROP),
    } satisfies Record<Price, string>,
    diff: receipt.diff,
    payout: formatTestUsdc(receipt.payout, lang),
    payoutMicro: receipt.payout,
  };
}

/** "₺50,75" / "₺50.75": the example rate as the line under the chart states it. */
export const chartRate = (lang: Lang) => formatTry(Math.round(EXAMPLE_USD_TRY * 100), lang);
