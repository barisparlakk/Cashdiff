// Run with `npm test` (node --test; Node 24 strips the types).
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";

const read = (path: string) => readFileSync(new URL(path, import.meta.url), "utf8").replaceAll("\r\n", "\n");
const PACKAGE = "../node_modules/@solana/wallet-adapter-react-ui/styles.css";
const installed = existsSync(new URL(PACKAGE, import.meta.url));

test("the copied wallet styles match the package, without its Google Fonts import", { skip: !installed }, () => {
  const [first, ...rest] = read(PACKAGE).split("\n");
  assert.match(first, /^@import url\('https:\/\/fonts\.googleapis\.com\//);
  const copy = read("../app/[lang]/app/wallet-adapter.css");
  assert.equal(copy.slice(copy.indexOf("*/\n") + 3), rest.join("\n"));
});

test("no stylesheet of ours loads anything from another site", () => {
  const css = read("../app/[lang]/app/wallet-adapter.css") + read("../app/[lang]/app/dashboard.css");
  assert.doesNotMatch(css.replace(/\/\*[\s\S]*?\*\//g, ""), /@import|https?:\/\//);
});
