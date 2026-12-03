import { test } from "node:test";
import assert from "node:assert/strict";
import { dailyCloses, liquidity, priceImpact, realReserveUsd, SAVE_OPTIONS, seriesChange, trustNotes, whatIf } from "./savings.ts";
import { coingeckoApi } from "./coingecko.ts";

const H = 3_600_000;
const D0 = Date.UTC(2026, 10, 1); // Nov 1

test("dailyCloses keeps the last price of each UTC day, oldest first, and drops bad points", () => {
  const pts: [number, number][] = [
    [D0 + 25 * H, 12], // Nov 2 01:00
    [D0 + 1 * H, 10],
    [D0 + 23 * H, 11], // Nov 1's last
    [D0 + 26 * H, 0], // not a price
    [D0 + 47 * H, 13], // Nov 2's last
  ];
  assert.deepEqual(dailyCloses(pts), [
    { day: "2026-11-01", price: 11 },
    { day: "2026-11-02", price: 13 },
  ]);
});

test("the 30-day change and the what-if", () => {
  const s = [
    { day: "a", price: 100 },
    { day: "b", price: 90 },
    { day: "c", price: 107 },
  ];
  assert.ok(Math.abs(seriesChange(s)! - 0.07) < 1e-12);
  assert.ok(Math.abs(whatIf(200, s)! - 214) < 1e-9);
  assert.equal(seriesChange([{ day: "a", price: 1 }]), null);
  assert.equal(whatIf(200, []), null);
});

test("liquidity: a ₺200 refund into a deep pool is fine, into a tiny one it isn't", () => {
  assert.ok(Math.abs(priceImpact(4, 900_000)! - 4 / 450_004) < 1e-12);
  assert.equal(liquidity(4, 900_000), "deep");
  assert.equal(liquidity(4, 1_000), "ok"); // 0.8%
  assert.equal(liquidity(4, 200), "thin"); // ~3.8%
  assert.equal(liquidity(4, null), "unknown");
  assert.equal(liquidity(4, 0), "unknown");
});

test("real reserve: spam pools that claim billions with little trading are left out", () => {
  // SOL's top pools on Dec 4: fake MONERO / SOL pools, then the real SOL / USDC pool.
  const pools = [
    { reserveUsd: 2_222_463_674, volume24hUsd: 2_896_693 },
    { reserveUsd: 2_278_258_046, volume24hUsd: 2_581_192 },
    { reserveUsd: 17_422_258, volume24hUsd: 219_808_012 },
    { reserveUsd: 338_406, volume24hUsd: 58_495 }, // quiet but real (5.8×)
    { reserveUsd: null, volume24hUsd: 10 },
    { reserveUsd: 5, volume24hUsd: null },
  ];
  assert.equal(realReserveUsd(pools), 17_422_258 + 338_406);
  assert.equal(realReserveUsd([]), null);
  assert.equal(realReserveUsd([{ reserveUsd: 1e9, volume24hUsd: 1 }]), null);
});

test("trust notes: issuer control is a note; concentration and few holders are flagged", () => {
  assert.deepEqual(trustNotes({ mintAuthority: true, freezeAuthority: true, top10Pct: 57, holders: 7223 }), ["issuer_controls"]);
  assert.deepEqual(trustNotes({ mintAuthority: false, freezeAuthority: false, top10Pct: 92, holders: 400 }), ["concentrated", "few_holders"]);
  assert.deepEqual(trustNotes({ mintAuthority: null, freezeAuthority: null, top10Pct: null, holders: null }), []);
});

test("options: USDC first (keep), unique mints and coin ids", () => {
  assert.equal(SAVE_OPTIONS[0].symbol, "USDC");
  assert.equal(new Set(SAVE_OPTIONS.map((o) => o.mint)).size, SAVE_OPTIONS.length);
  assert.equal(new Set(SAVE_OPTIONS.map((o) => o.coinId)).size, SAVE_OPTIONS.length);
});

test("the API key picks the host, and keys only go in headers", () => {
  const pro = coingeckoApi({ COINGECKO_API_KEY: "k1" });
  assert.equal(pro.base, "https://pro-api.coingecko.com/api/v3");
  assert.deepEqual(pro.headers, { "x-cg-pro-api-key": "k1" });
  const demo = coingeckoApi({ COINGECKO_DEMO_API_KEY: "k2" });
  assert.equal(demo.onchain, "https://api.coingecko.com/api/v3/onchain");
  assert.deepEqual(demo.headers, { "x-cg-demo-api-key": "k2" });
  const none = coingeckoApi({});
  assert.deepEqual(none.headers, {});
  assert.ok(!JSON.stringify([pro.base, pro.onchain, demo.base]).includes("k1"));
});
