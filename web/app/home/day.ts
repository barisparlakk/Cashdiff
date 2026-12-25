// The example purchase behind the 30-day chart. Time moves in half days; the prices are the
// site's example amounts, and the states follow the payout rules.

import { formatTry } from "../../lib/money.ts";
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

/** The day the first lasting drop is seen, and the day of the second check that confirms it. */
export const FOUND_DAY = 14;
export const PAID_DAY = 15;

export type DayState = "watching" | "brief" | "found" | "paid" | "done";

export type Price = "paid" | "brief" | "low" | "later";

/** Heights on the chart, in kuruş. */
export const PRICE_KURUS: Record<Price, number> = {
  paid: EXAMPLE.paid,
  brief: EXAMPLE_BRIEF_DROP,
  low: EXAMPLE.qualifying,
  later: EXAMPLE_LATER_DROP,
};

export function priceOn(day: number): Price {
  if (day >= 6 && day < 6.5) return "brief";
  if (day < FOUND_DAY) return "paid";
  return day < 22 ? "low" : "later";
}

export function stateOn(day: number): DayState {
  if (day >= 6 && day < 7) return "brief";
  if (day < FOUND_DAY) return "watching";
  if (day < PAID_DAY) return "found";
  return day < 22 ? "paid" : "done";
}

/** The amounts as the chart prints them: lira in Turkish, dollars in English. */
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
  };
}

/** "₺50,75" / "₺50.75": the example rate as the line under the chart states it. */
export const chartRate = (lang: Lang) => formatTry(Math.round(EXAMPLE_USD_TRY * 100), lang);
