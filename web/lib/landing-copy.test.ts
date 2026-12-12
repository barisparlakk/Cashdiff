import { test } from "node:test";
import assert from "node:assert/strict";
import { copy } from "../app/i18n-copy.ts";

// The front page names buttons from the demo store and the Android app; these must match them
// exactly (demo-store/lib/i18n-copy.ts, mobile/constants/copy.ts).
const LABELS = {
  tr: ["CashDiff uygulamasında koru", "Demo mağazadan al", "Alışverişi koru"],
  en: ["Protect it in the CashDiff app", "Buy from the demo store", "Protect a purchase"],
} as const;

for (const lang of ["tr", "en"] as const) {
  test(`${lang}: front page uses the store and app button labels, and says payouts are test USDC`, () => {
    const t = copy[lang];
    const text = JSON.stringify(t);
    for (const label of LABELS[lang]) assert.ok(text.includes(label), `missing label: ${label}`);

    // Wherever USDC is promised as a payout, devnet test USDC is said in the same breath.
    assert.match(t.hero.lead, /test USDC/);
    for (const step of t.how.steps) if (/USDC/.test(step.body)) assert.match(step.body, /test USDC/);
    for (const f of t.seeker.features) if (/USDC/.test(f.body)) assert.match(f.body, /test USDC/);

    // The receipt pays the first qualifying drop, not the lowest price.
    assert.doesNotMatch(JSON.stringify(t.hero.receipt), /lowest|en düşük/i);
    // The Chrome extension is a desktop thing.
    assert.match(t.tryIt.extension.body, /Android/);
  });
}

test("TR and EN FAQs have the same number of questions", () => {
  assert.equal(copy.tr.faq.items.length, copy.en.faq.items.length);
});
