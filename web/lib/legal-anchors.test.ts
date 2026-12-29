// Run with `npm test` (node --test; Node 24 strips the types).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

// Copy files are .tsx and cannot be imported by node directly, so collect section ids from source.
function readSectionIds(relPath: string): { tr: string[]; en: string[] } {
  const source = readFileSync(resolve(import.meta.dirname, "..", relPath), "utf8");
  const parts = source.split(/\r?\n  en: \{\r?\n/);
  assert.equal(parts.length, 2, `${relPath}: expected a single "  en: {" split`);
  const extract = (block: string) => [...block.matchAll(/^\s+id: "([^"]+)",$/gm)].map((m) => m[1]);
  return { tr: extract(parts[0]), en: extract(parts[1]) };
}

for (const file of ["app/[lang]/privacy/copy.tsx", "app/[lang]/terms/copy.tsx"]) {
  test(`${file}: section ids align across languages without duplicates`, () => {
    const { tr, en } = readSectionIds(file);

    assert.ok(tr.length > 0, `${file}: expected at least one section`);
    assert.equal(tr.length, en.length, `${file}: tr and en section counts must match`);
    assert.equal(new Set(tr).size, tr.length, `${file}: duplicate id in tr`);
    assert.equal(new Set(en).size, en.length, `${file}: duplicate id in en`);

    const enSet = new Set(en);
    for (let i = 0; i < tr.length; i++) {
      if (enSet.has(tr[i])) {
        assert.equal(en[i], tr[i], `${file}: shared id "${tr[i]}" must sit at the same index`);
      }
    }
  });
}
