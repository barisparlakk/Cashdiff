import assert from "node:assert/strict";
import { test } from "node:test";
import { RETURN_COUNTS, RETURN_STAGES, returnExample } from "./return-example.ts";

test("the store example keeps a confirmed price drop provisional through review", () => {
  for (const returned of RETURN_COUNTS) {
    for (const stage of ["open", "review"] as const) {
      const result = returnExample(returned, stage);
      assert.equal(result.estimate, (2 - returned) * 15_000);
      assert.equal(result.eligible, 0);
    }
  }
});

test("the example counts only units kept after the store confirms", () => {
  assert.equal(returnExample(0, "confirmed").eligible, 30_000);
  assert.deepEqual(returnExample(1, "confirmed"), {
    kept: 1, difference: 15_000, estimate: 15_000, eligible: 15_000,
  });
  for (const stage of RETURN_STAGES) {
    const all = returnExample(2, stage);
    assert.equal(all.estimate, 0);
    assert.equal(all.eligible, 0);
  }
});
