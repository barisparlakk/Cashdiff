// Run with `npm test` (node --test; Node 24 strips the types).
import { test } from "node:test";
import assert from "node:assert/strict";
import robots from "../app/robots.ts";
import sitemap from "../app/sitemap.ts";
import { PAGE_KEYS, pageLanguages, pageMetadata, pagePath, SITE_URL } from "../app/seo.ts";

test("every page has an unprefixed Turkish canonical and an /en English canonical", () => {
  for (const page of PAGE_KEYS) {
    const tr = pagePath(page, "tr");
    const en = pagePath(page, "en");
    assert.equal(tr.startsWith("/"), true);
    assert.equal(tr.startsWith("/tr"), false);
    assert.equal(tr.startsWith("/en"), false);
    assert.equal(en === "/en" || en.startsWith("/en/"), true);
    if (page !== "home") {
      assert.equal(tr.endsWith("/"), false);
    }
    assert.equal(en.endsWith("/"), false);

    assert.equal(pageMetadata(page, "tr").alternates?.canonical, tr);
    assert.equal(pageMetadata(page, "en").alternates?.canonical, en);
  }
});

test("both languages of a page declare the same three hreflang links including their canonical", () => {
  for (const page of PAGE_KEYS) {
    const trMeta = pageMetadata(page, "tr");
    const enMeta = pageMetadata(page, "en");
    const expected = pageLanguages(page);

    assert.deepEqual(Object.keys(expected).sort(), ["en", "tr", "x-default"]);
    assert.equal(expected["x-default"], expected.en);
    assert.deepEqual(trMeta.alternates?.languages, expected);
    assert.deepEqual(enMeta.alternates?.languages, expected);

    const values = Object.values(expected);
    assert.equal(values.includes(String(trMeta.alternates?.canonical)), true);
    assert.equal(values.includes(String(enMeta.alternates?.canonical)), true);
  }
});

test("sitemap lists 20 unique canonical URLs and home has no trailing slash", () => {
  const entries = sitemap();
  assert.equal(entries.length, 20);

  const urls = entries.map((e) => e.url);
  assert.equal(new Set(urls).size, 20);

  const expected = PAGE_KEYS.flatMap((page) =>
    (["tr", "en"] as const).map((lang) => {
      const path = pagePath(page, lang);
      return path === "/" ? SITE_URL : `${SITE_URL}${path}`;
    }),
  );
  assert.deepEqual(urls, expected);
  assert.equal(urls[0], SITE_URL);
  assert.equal(urls[0].endsWith("/"), false);
});

test("robots names the sitemap and blocks only /api/", () => {
  const result = robots();
  assert.equal(result.sitemap, `${SITE_URL}/sitemap.xml`);
  assert.deepEqual(result.rules, {
    userAgent: "*",
    allow: "/",
    disallow: "/api/",
  });
});

test("preview image alt text differs by language", () => {
  const trImages = pageMetadata("home", "tr").openGraph?.images;
  const enImages = pageMetadata("home", "en").openGraph?.images;
  const trImg = Array.isArray(trImages) ? trImages[0] : trImages;
  const enImg = Array.isArray(enImages) ? enImages[0] : enImages;
  assert.equal(typeof trImg === "object" && trImg !== null && "alt" in trImg, true);
  assert.equal(typeof enImg === "object" && enImg !== null && "alt" in enImg, true);
  const trAlt = (trImg as { alt?: string }).alt;
  const enAlt = (enImg as { alt?: string }).alt;
  assert.ok(trAlt);
  assert.ok(enAlt);
  assert.notEqual(trAlt, enAlt);
});
