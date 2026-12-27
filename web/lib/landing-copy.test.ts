import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { APK_URL, MOBILE_README_URL, SITE_ROUTES } from "../app/home-config.ts";
import { copy } from "../app/i18n-copy.ts";
import { dashCopy } from "../app/[lang]/app/copy.ts";
import { keywords, pageMetadata } from "../app/seo.ts";

test("dashboard describes estimated dollar amounts until the pool rate is live", () => {
  assert.match(dashCopy.en.rateNote(false), /estimates.*approximate/);
  assert.match(dashCopy.en.rateNote(true), /current rate/);
  assert.equal(dashCopy.tr.rateNote(false), null);
  assert.equal(dashCopy.tr.rateNote(true), null);
});

const source = (path: string) => readFileSync(new URL(path, import.meta.url), "utf8");
const storeCopy = source("../../demo-store/lib/i18n-copy.ts");
const mobileCopy = source("../../mobile/constants/copy.ts");
const extensionCopy = source("../../extension/lib/i18n.js");
const LABELS = {
  tr: { protectInApp: "CashDiff uygulamasında koru", buyDemo: "Demo mağazadan al", title: "Alışverişi koru" },
  en: { protectInApp: "Protect it in the CashDiff app", buyDemo: "Buy from the demo store", title: "Protect a purchase" },
} as const;

for (const lang of ["tr", "en"] as const) {
  test(`${lang}: setup guide uses the store and app button labels, and says payouts are test USDC`, () => {
    const t = copy[lang];
    const text = t.tryIt.demo.steps.join(" ");
    for (const [key, label] of Object.entries(LABELS[lang])) {
      const file = key === "protectInApp" ? storeCopy : mobileCopy;
      assert.ok(file.includes(`${key}: '${label}'`), `upstream label changed: ${label}`);
      assert.ok(text.includes(label), `missing label: ${label}`);
    }

    const protect = lang === "tr" ? "Korumaya al" : "Protect";
    const signIn = lang === "tr" ? "Cüzdanla giriş yap" : "Sign in with wallet";
    assert.ok(extensionCopy.includes(`protect: '${protect}'`));
    assert.ok(mobileCopy.includes(`signInCta: '${signIn}'`));
    assert.ok(t.tryIt.mobile.steps.join(" ").includes(`“${signIn}”`));
    for (const section of [text, t.tryIt.extension.steps.join(" "), t.how.steps[0].body]) {
      assert.ok(section.includes(`“${protect}”`), `missing extension button: ${protect}`);
    }

    // Wherever USDC is promised as a payout, devnet test USDC is said in the same breath.
    assert.match(t.hero.lead, /test USDC/);
    for (const step of t.how.steps) if (/USDC/.test(step.body)) assert.match(step.body, /test USDC/);
    for (const f of t.seeker.features) {
      const feature = `${f.title} ${f.short}`;
      if (/USDC/.test(feature)) assert.match(feature, /test USDC/);
    }
    const answers = t.faq.items.map(({ a }) => a).join(" ");
    assert.match(answers, lang === "tr" ? /yaklaşık %2/ : /about 2%/);
    assert.match(answers, lang === "tr" ? /Demo mağaza kendi siparişlerini numarasıyla/ : /demo store keeps its own orders with their numbers/);
    assert.doesNotMatch(answers, /—/);
    const signInAnswer = t.faq.items.find(({ q }) => /giriş yapabilirim|sign in to the mobile/.test(q))?.a ?? "";
    assert.match(signInAnswer, /Testnet/);
    assert.ok(dashCopy[lang].signInMobileNote && dashCopy[lang].signInMobileLink);

    // The receipt pays the first qualifying drop, not the lowest price.
    assert.doesNotMatch(JSON.stringify(t.hero.receipt), /lowest|en düşük/i);
  });

  test(`${lang}: setup covers the four documented paths and devnet limits`, () => {
    const { lead, mobile, demo, app, extension } = copy[lang].tryIt;
    for (const guide of [mobile, demo, app, extension]) {
      assert.ok(guide.name && guide.status && guide.body && guide.link);
      assert.ok(guide.steps.length >= 3);
    }
    assert.match(lead, /5 test USDC/);
    assert.match(lead, /devnet/);
    assert.match(mobile.status, /APK/);
    assert.match(mobile.link, /APK/);
    assert.match(mobile.link, /GitHub/);
    assert.match(mobile.steps[0], /Assets/);
    const guide = [...demo.steps, ...mobile.steps, demo.body, mobile.body];
    const timed = guide.filter((line) => /a minute|bir dakika/i.test(line));
    assert.equal(timed.length, 1, "describe the automatic demo only once");
    assert.match(timed[0], lang === "tr" ? /otomatik demo açıksa/i : /if automatic demo pricing is enabled/i);
    assert.match(demo.result, lang === "tr" ? /Alışverişler.*İadeler/ : /Purchases.*Refunds/);
    assert.ok(mobile.sourceLink);
    assert.match(mobile.steps[0], /\.apk/);
    assert.doesNotMatch(mobile.steps.join(" "), /npm install|npm run android|\.env\.example/i);
    assert.match(demo.steps.join(" "), /24 (hours|saat).*20 (seconds|saniye)/);
    assert.match(app.steps.join(" "), /Phantom.*Google/);
    assert.match(extension.status, /masaüstü|Desktop/);
    assert.match(extension.steps.join(" "), /chrome:\/\/extensions.*extension\//);
  });

  test(`${lang}: payout rules and simulated results agree with the 30-day study`, () => {
    const { faq, numbers, judges } = copy[lang];
    const tr = lang === "tr";
    const answers = faq.items.map(({ a }) => a).join(" ");
    assert.match(answers, tr ? /İki düşük fiyatın da 30 günlük/ : /Both lower prices.*within the 30 days/);
    assert.match(answers, tr ? /Başlangıç fiyatı.*ürün sayfasında/ : /price on the store’s product page when/);
    assert.match(numbers.dataTitle, tr ? /simülasyon/ : /simulation/);
    assert.match(numbers.dataNote, tr ? /80’i.*1\.842 örnek/ : /80 had.*1,842 simulated/);
    for (const figure of [tr ? "42,6" : "42.6", tr ? "0,52" : "0.52", tr ? "8,6" : "8.6"]) {
      assert.ok(numbers.facts.some(([, value]) => value.includes(figure)));
    }
    for (const section of [numbers.dataNote, judges.model.body]) {
      assert.match(section, tr ? /%3,27/ : /3\.27%/);
    }
  });

  test(`${lang}: public pages have localized metadata and matching canonical paths`, () => {
    for (const key of ["home", "start", "how-it-works", "faq", "about", "stores"] as const) {
      const metadata = pageMetadata(key, lang);
      const other = pageMetadata(key, lang === "en" ? "tr" : "en");
      const path = key === "home" ? "/" : `/${key}`;
      assert.equal(metadata.alternates?.canonical, path);
      assert.equal(metadata.openGraph?.url, path);
      assert.ok(metadata.title && metadata.description);
      assert.notEqual(metadata.title, other.title);
      assert.notEqual(metadata.description, other.description);
    }
  });
}

test("TR and EN have matching guides, rules, questions and features", () => {
  const { tr, en } = copy;
  for (const key of ["demo", "app", "extension", "mobile"] as const) {
    assert.equal(tr.tryIt[key].steps.length, en.tryIt[key].steps.length, key);
  }
  assert.equal(tr.how.steps.length, en.how.steps.length);
  assert.equal(tr.numbers.facts.length, en.numbers.facts.length);
  assert.equal(tr.numbers.offlineRules.length, en.numbers.offlineRules.length);
  assert.equal(tr.faq.items.length, en.faq.items.length);
  assert.equal(tr.seeker.features.length, en.seeker.features.length);
});

test("public copy and metadata use typographic apostrophes", () => {
  // Include dynamic captions and intervals, but ignore comments and source delimiters.
  const strings = JSON.stringify(copy, (_, value) => typeof value === "function" ? value("1") : value);
  assert.doesNotMatch(strings, /'/);
  assert.doesNotMatch(keywords, /'/);
  for (const lang of ["tr", "en"] as const) {
    for (const key of ["home", "start", "how-it-works", "faq", "about", "stores", "app", "pool", "privacy", "terms"] as const) {
      assert.doesNotMatch(JSON.stringify(pageMetadata(key, lang)), /'/);
    }
  }
});

test("each navigation route has a page and internal fragments resolve on the target page", () => {
  assert.deepEqual(Object.values(SITE_ROUTES), ["/", "/start", "/how-it-works", "/faq", "/about", "/stores"]);
  const shell = source("../app/SitePage.tsx") + source("../app/AppNav.tsx");
  const pages = new Map<string, string>();
  for (const [key, path] of Object.entries(SITE_ROUTES)) {
    const page = source(`../app/[lang]${path === "/" ? "" : path}/page.tsx`);
    const content = page + (path === "/" ? source("../app/Landing.tsx") : "");
    assert.ok(content.includes(`current="${key}"`), `wrong current page for ${path}`);
    pages.set(path, shell + content);
  }
  for (const [path, page] of pages) {
    for (const [, href] of page.matchAll(/href="((?:\/[^"#]*)?#[^"]*)"/g)) {
      const [route, id] = href.split("#");
      const target = pages.get(route || path);
      assert.ok(target, `unknown page: ${href}`);
      // The setup cards render their IDs from the paths array.
      const card = target.includes("id={id}") && target.includes(`id: "${id}"`);
      assert.ok(target.includes(`id="${id}"`) || card, `broken link from ${path}: ${href}`);
    }
  }
  assert.ok(pages.get("/")?.includes('id="faq"'), "legacy Android link /#faq");
});

test("hero receipt: English in dollars at the fixed example rate, Turkish in lira", async () => {
  const { EXAMPLE_USD_TRY, exampleRateLabel, exampleReceipt } = await import("../app/home-config.ts");
  const en = exampleReceipt("en");
  const tr = exampleReceipt("tr");
  for (const v of [en.paid, en.qualifying, en.diff]) assert.match(v, /^\$\d/, `EN should be USD: ${v}`);
  for (const v of [tr.paid, tr.qualifying, tr.diff]) assert.match(v, /^₺\d/, `TR should be TRY: ${v}`);
  assert.equal(en.paid, "$25.60");
  assert.equal(tr.paid, "₺1.299,00");

  // The dollar column adds up, and the USDC line equals the dollar difference (USDC ≈ $1).
  const cents = (s: string) => Math.round(Number(s.replace(/[^0-9.]/g, "")) * 100);
  assert.equal(cents(en.paid) - cents(en.qualifying), cents(en.diff));
  assert.equal(en.payout, cents(en.diff) * 10_000);

  // The rate is stated in the English caption; Turkish caption is unchanged.
  assert.equal(EXAMPLE_USD_TRY, 50.75);
  assert.match(copy.en.hero.receipt.caption(exampleRateLabel()), /Example rate: ₺50\.75 = \$1/);
  assert.doesNotMatch(copy.tr.hero.receipt.caption(exampleRateLabel()), /\$/);
});

for (const lang of ["tr", "en"] as const) {
  test(`${lang}: Android APK is downloadable from GitHub Releases; no Firebase or outdated APK caveats`, () => {
    const { mobile, demo } = copy[lang].tryIt;
    const allPublic = JSON.stringify(copy[lang], (_, value) => typeof value === "function" ? value("1") : value);
    assert.match(APK_URL, /\/releases\/latest$/);
    assert.match(MOBILE_README_URL, /\/mobile#readme$/);
    const startPage = source("../app/[lang]/start/page.tsx");
    assert.ok(startPage.includes("APK_URL"));
    assert.ok(startPage.includes("MOBILE_README_URL"));
    assert.doesNotMatch(allPublic, /no current APK|yayımlanmadı/i);
    assert.doesNotMatch(allPublic, /Firebase/i);
    assert.doesNotMatch(demo.body, /store operator|mağaza yetkilisi/i);
    assert.doesNotMatch(demo.steps.join(" "), /yönetici panelinden|open the admin/i);
    assert.doesNotMatch(mobile.steps.join(" "), /npm /i);
    for (const f of copy[lang].seeker.features) assert.ok(f.short);
  });
}

test("homepage words: TR and EN have the same shape and typographic apostrophes", async () => {
  const { homeCopy } = await import("../app/home/home-copy.ts");
  const shape = (value: unknown): unknown =>
    value && typeof value === "object"
      ? Object.fromEntries(Object.entries(value).map(([k, v]) => [k, shape(v)]))
      : typeof value;
  assert.deepEqual(shape(homeCopy.tr), shape(homeCopy.en));
  const strings = JSON.stringify(homeCopy, (_, v) => (typeof v === "function" ? v("1") : v));
  assert.doesNotMatch(strings, /'/);
});

test("homepage words say test USDC wherever USDC is promised", async () => {
  const { homeCopy } = await import("../app/home/home-copy.ts");
  for (const lang of ["tr", "en"] as const) {
    const sentences: string[] = [];
    JSON.stringify(homeCopy[lang], (key, v) => {
      // The example rate line states a rate, not a payout.
      if (typeof v === "string" && key !== "rate") sentences.push(v);
      return v;
    });
    for (const s of sentences) if (/USDC/.test(s)) assert.match(s, /test USDC/i, s);
    // Landing takes the fee and stored-data answers from the FAQ page by position.
    assert.match(copy[lang].faq.items[2].q, /ücretli|fee/);
    assert.match(copy[lang].faq.items[10].q, /bilgilerimi|information/);
    assert.match(copy[lang].faq.items[11].q, /iade|return/);
    assert.match(copy[lang].faq.items[11].a, /geri alınmaz|won’t reverse/);
  }
});

test("30-day chart: the payout is the receipt's, after a 24-hour wait", async () => {
  const { exampleReceipt } = await import("../app/home-config.ts");
  const { chartAmounts, priceOn, stateOn, FOUND_DAY, PAID_DAY, REST_STEP } = await import("../app/home/day.ts");
  for (const lang of ["tr", "en"] as const) {
    const receipt = exampleReceipt(lang);
    const amounts = chartAmounts(lang);
    assert.equal(amounts.diff, receipt.diff);
    assert.equal(amounts.price.paid, receipt.paid);
    assert.equal(amounts.price.low, receipt.qualifying);
  }
  assert.equal(PAID_DAY - FOUND_DAY, 1);
  assert.deepEqual(
    [0, 6, 7, 14, 14.5, 15, 22, 30].map((d) => [stateOn(d), priceOn(d)]),
    [
      ["watching", "paid"],
      ["brief", "brief"],
      ["watching", "paid"],
      ["found", "low"],
      ["found", "low"],
      ["paid", "low"],
      ["done", "later"],
      ["done", "later"],
    ],
  );
  assert.equal(stateOn(REST_STEP / 2), "paid");
});

for (const lang of ["tr", "en"] as const) {
  test(`${lang}: the cost figures are the 30-day ones, and a cost always names the 5 USDC cap`, () => {
    const { numbers, judges } = copy[lang];
    const all = JSON.stringify(numbers) + JSON.stringify(judges.model);
    assert.match(all, /42[.,]6/);
    assert.match(all, /0[.,]52/);
    assert.doesNotMatch(all, /4–5|0[.,]06|0\.1%|binde bir|79 |14–20|14 to 20/);
    const cost = numbers.facts.find(([, value]) => /0[.,]52/.test(value));
    assert.match(cost![0], /5 USDC/);
    assert.match(judges.model.body, /5 test USDC/);
  });
}
