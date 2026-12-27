import { EXAMPLE } from "../app/home-config.ts";

// The /stores illustration only. Two identical items, prices in kuruş, no
// earlier credits or cap. This is separate from the live devnet payout rules.
export const RETURN_COUNTS = [0, 1, 2] as const;
export const RETURN_STAGES = ["open", "review", "confirmed"] as const;
export type ReturnCount = (typeof RETURN_COUNTS)[number];
export type ReturnStage = (typeof RETURN_STAGES)[number];

export function returnExample(returned: ReturnCount, stage: ReturnStage) {
  const kept = 2 - returned;
  const difference = EXAMPLE.paid - EXAMPLE.qualifying;
  const estimate = kept * difference;
  // "confirmed" represents both a closed window and a fresh store confirmation.
  const eligible = stage === "confirmed" ? estimate : 0;
  return { kept, difference, estimate, eligible };
}
