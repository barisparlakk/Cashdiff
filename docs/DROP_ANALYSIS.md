# Drop analysis (first pass, Nov 20)

Question for the pitch: if someone buys one of these products, how often would CashDiff pay, how much, and what commission covers it? Re-run with `cd agent && npm run analysis` (planned again for Thu Nov 26).

## For the deck (Vatan + MediaMarkt, 3-day horizon)

Ranges run from "uncertain products excluded" (72 products) to "all products" (79). Read them as floors (see below).

- **About 1 in 4 purchases sees a lower price within 3 days** (23%).
  - **About half of those dips bounce back within a day** (12–13%). A naive "refund any drop" would pay on them; CashDiff doesn't.
  - **About 1 in 20 purchases is paid** (4–5%; 95% intervals roughly 1–8%).
  - **Another ~6% are still down but haven't lasted 24 h by the end of the data.** Some of these would be paid later.
- **Night prices are real and the 24 h rule is built for them.** On both Vatan and MediaMarkt, many products show a lower price only at the 00:17 (TR) read and are back by morning. Examples:
  - TCL 65" TV: 79.999 → 67.999 TL on 3 of 6 nights.
  - iPhone 15 at Vatan: 61.999 → 56–58.000 TL.
  - iPad at MediaMarkt: 29.999 → 27.499 TL.

  Checked Nov 20: the page carries a single price, the night price isn't on it in the daytime, and the seller is the same. So this is time-of-day pricing, not a misread. Whether a buyer can actually check out at the night price we can't test without buying.
- **Real drops are large: about 1.700–2.900 TL** on products averaging about 36–38.000 TL. The 240 TL cap is hit on nearly every payout.
- **Cost per purchase:**
  - With the cap: about 0.2–0.26 USDC (about 10–12 TL), **0.06–0.10% of the price**.
  - Paying the full difference instead: about 74–153 TL, **0.29–0.49% of the price**. That's the break-even commission without a cap.
- **Shadow-mode revenue vs payouts: no data yet.** `shadow_purchases` is empty until testers record purchases.

## Read these numbers as floors, not 30-day rates

- **Only 5.7 days of data** (Nov 14 15:53 → Nov 20 07:40 UTC). A horizon of h days counts only purchases with at least h days of data after them. **The 30-day rate is higher; we don't extrapolate it.** The 5-day row rests on purchase moments from the first day only (about 2 per product), so the headline uses 3 days.
- **Before the campaign season:** late-November campaigns (Black Friday / Efsane Cuma) are not in this data yet. Expect higher rates on the re-run.
- **Reads every ~8 h** (00:17, 08:17, 16:17 TR). Shorter dips and recoveries are invisible here; the live watcher reads real stores every 2 h.
- **The sample unit is the product.** Many purchase moments of one product share one price path, so intervals come from a bootstrap over products (n = 72, so they are wide).
- **Hand-picked basket:** mostly electronics (phones, laptops, TVs, tablets, monitors, watches). It is not a random sample of what people buy.
- **Placeholder rate:** 48 TL/USDC (the devnet pool's `kurus_per_usdc = 4800`, INTERFACES open question 3). The cap is 5 USDC = 240 TL at that rate.
- **Commission rates aren't asserted here.** The break-even rate is what any real commission has to beat. Real affiliate rates need a source.
- **Data quality:**
  - Demo-store and LLM reads are excluded.
  - Seven products are flagged as uncertain: a read 30%+ above both neighbours that then comes back (e.g. a Philips coffee machine 1.699 → 3.839 → 1.699 TL; the Honor and Bilicra watches). For the Honor watch the higher amount is on the page today as a secondary price (probably the crossed-out list price), so those reads may be misreads. The deck ranges include and exclude them.
  - Several paid cases are purchases right after a price rise that later came back (e.g. Lenovo Ideapad 45.999 → 54.999 → 44.999 TL). This is realistic shop behaviour, but worth knowing.

## Method

- **Simulated purchases:** every collector read of a real-store product is a possible purchase moment, at that read's price.
- **The agent's own payout rules:** the reads after that moment are replayed through `agent/src/drops.ts`, the code the agent pays with (`agent/src/simulate.ts`):
  - attest a read to start or complete a pair;
  - close attestations when the price recovers;
  - pay when two reads at least 24 h apart are both below the purchase price, with no recovery between them;
  - pay on the higher of the two, capped at 5 USDC.
- **Tests:** `simulate.test.ts` checks the edge cases:
  - a dip seen 23 h apart doesn't pay;
  - a dip seen 25 h apart pays;
  - night-price swings never pay;
  - the cap applies.
- **Naive comparison:** "Naive: any dip" means any later read below the purchase price within the horizon. It splits into paid, bounced back (back at or above the purchase price by the end), and still down (below at the end, but not yet 24 h).
- **Break-even commission:** the expected payout per purchase divided by the purchase price, averaged over products.

## Full output (Nov 20)

Data: 2026-11-14T15:53 → 2026-11-20T05:33 UTC, collector reads about every 8 h (00:17, 08:17, 16:17 TR).
Products: 96 real-store (86 Vatan/MediaMarkt, 10 Amazon, data only). Demo-store and LLM reads excluded.
Payout rule: the agent's own (drops.ts): two reads ≥ 24 h apart below the purchase price, no recovery between; pays on the higher one; cap 5 USDC = 240 TL at the placeholder rate of 48 TL/USDC.
Every read is a possible purchase moment; a horizon counts only purchases with ≥ h days of data after them. Percentages are averages over products, with 95% bootstrap intervals.
Uncertain products (a read 30%+ above both neighbours that comes back, possibly a misread): Bilicra B-Sport Go Akıllı Saat Yeşil; Honor Choice Watch 2i Akıllı Saat Beyaz; Honor Choice Watch 2i Akıllı Saat Siyah; PHILIPS HDA150/60 Türk Kahve Makinesi (S; MSI KATANA 15 HX B14WFK-817XTR  DDR5 RTX; SAMSUNG 27" ODYSSEY G5 1Ms 200Hz 2K IPS ; Honor Pad X9a 2.8Ghz 8Gb 128Gb 11.5''-An.

### Vatan + MediaMarkt, all products

| Horizon | Products | Purchases | Avg price | Paid (24 h rule) | Naive: any dip | Dipped, bounced back | Still down at the end (< 24 h so far) | Avg drop when paid | Hit the cap | Expected cost per purchase (capped) | Break-even commission (capped) | Expected cost (no cap) | Break-even commission (no cap) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 2 days | 85 | 1096 | 37616 TL | 2.2% (1.1%–3.5%) | 16.9% (11.4%–22.1%) | 7.5% (4.0%–11.6%) | 7.2% (4.5%–10.0%) | 3301 TL | 96.2% | 0.11 USDC (0.05 USDC–0.18 USDC) | 0.08% (0.02%–0.13%) | 72 TL (16 TL–170 TL) | 0.29% (0.12%–0.45%) |
| 3 days | 79 | 702 | 36083 TL | 5.2% (2.5%–8.3%) | 23.3% (16.8%–30.3%) | 11.9% (6.8%–17.4%) | 6.2% (4.1%–8.6%) | 2946 TL | 97.3% | 0.26 USDC (0.13 USDC–0.41 USDC) | 0.10% (0.04%–0.18%) | 153 TL (45 TL–332 TL) | 0.49% (0.24%–0.80%) |
| 4 days | 79 | 396 | 36010 TL | 5.3% (1.5%–9.6%) | 24.3% (16.5%–32.4%) | 15.2% (8.4%–22.0%) | 3.8% (2.0%–6.1%) | 3886 TL | 100.0% | 0.27 USDC (0.08 USDC–0.48 USDC) | 0.05% (0.01%–0.12%) | 207 TL (41 TL–487 TL) | 0.42% (0.13%–0.79%) |
| 5 days | 79 | 160 | 35809 TL | 5.7% (1.3%–10.8%) | 25.9% (17.7%–34.2%) | 12.7% (6.3%–18.4%) | 7.6% (3.2%–13.3%) | 1803 TL | 100.0% | 0.28 USDC (0.06 USDC–0.54 USDC) | 0.06% (0.01%–0.12%) | 103 TL (20 TL–197 TL) | 0.35% (0.06%–0.69%) |

### Vatan + MediaMarkt, uncertain products excluded

| Horizon | Products | Purchases | Avg price | Paid (24 h rule) | Naive: any dip | Dipped, bounced back | Still down at the end (< 24 h so far) | Avg drop when paid | Hit the cap | Expected cost per purchase (capped) | Break-even commission (capped) | Expected cost (no cap) | Break-even commission (no cap) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 2 days | 78 | 998 | 39431 TL | 1.7% (0.6%–3.1%) | 17.2% (11.7%–22.4%) | 8.1% (4.3%–12.5%) | 7.4% (4.8%–10.0%) | 1816 TL | 94.4% | 0.08 USDC (0.03 USDC–0.15 USDC) | 0.03% (0.01%–0.06%) | 30 TL (7 TL–63 TL) | 0.13% (0.04%–0.27%) |
| 3 days | 72 | 639 | 37868 TL | 4.3% (1.4%–8.5%) | 23.5% (16.8%–31.9%) | 12.9% (7.9%–19.5%) | 6.3% (3.8%–9.0%) | 1710 TL | 96.4% | 0.21 USDC (0.06 USDC–0.42 USDC) | 0.06% (0.02%–0.12%) | 74 TL (13 TL–147 TL) | 0.29% (0.08%–0.51%) |
| 4 days | 72 | 361 | 37747 TL | 5.0% (0.6%–10.6%) | 25.3% (16.9%–34.7%) | 16.7% (10.0%–24.2%) | 3.6% (1.7%–5.6%) | 1756 TL | 100.0% | 0.25 USDC (0.03 USDC–0.53 USDC) | 0.06% (0.01%–0.13%) | 88 TL (14 TL–176 TL) | 0.35% (0.05%–0.72%) |
| 5 days | 72 | 146 | 37648 TL | 4.9% (0.7%–10.4%) | 27.1% (19.4%–37.5%) | 13.9% (6.9%–20.8%) | 8.3% (4.2%–13.9%) | 1461 TL | 100.0% | 0.24 USDC (0.03 USDC–0.52 USDC) | 0.06% (0.01%–0.13%) | 71 TL (14 TL–158 TL) | 0.33% (0.05%–0.72%) |

Paid purchases at the 3-day horizon (first one per product), for a manual check:
- vatan: Huawei Watch GT6 41 mm Akıllı Saat Altın: bought 11-16 06:54 at 14999 TL, paid on 12999 TL after 63 h
- mediamarkt: QCY Melobuds N50 Anc Ht12 6 Mikrofonlu 5.4 Bluetooth Kü: bought 11-16 06:55 at 1199 TL, paid on 1050 TL after 35 h
- vatan: Acer Aspire Go 16 1.Nesil Core 5 120U-8Gb-512Gb Ssd-16i: bought 11-16 21:18 at 32599 TL, paid on 31999 TL after 49 h
- vatan: Asus Vivobook 15 3.Nesil Core 5 315-16Gb-512Gb Ssd-15.6: bought 11-16 06:55 at 45719 TL, paid on 44999 TL after 35 h
- mediamarkt: APPLE iPad (A16) Wi-Fi 128 GB Tablet Gümüş MD3Y4TU/A: bought 11-16 06:55 at 30999 TL, paid on 29999 TL after 37 h
- vatan: Asus Vivobook Go 15 Ryzen 5 40-8Gb-512Gb Ssd-15.6inc-W1: bought 11-14 21:18 at 29999 TL, paid on 28499 TL after 69 h
- vatan: Lenovo Ideapad Slim 3 13.Nesil Core i5 13420H-16Gb-512G: bought 11-15 21:18 at 54999 TL, paid on 47999 TL after 45 h
- mediamarkt: APPLE iPhone 13 Pro 6 GB 128 GB Akıllı Telefon Koyu Gri: bought 11-14 21:18 at 44864 TL, paid on 43249 TL after 70 h
- vatan: LG 27" ULTRAGEAR 27G610A-B 1Ms 200Hz QHD IPS GAMING MON: bought 11-17 05:19 at 12079 TL, paid on 10699 TL after 41 h
- vatan: ONVO 40VQ80F2FA 40inc 102 cm FHD WhaleOS Android Smart : bought 11-14 21:21 at 11299 TL, paid on 10299 TL after 72 h

### vatan only (suspects excluded)

| Horizon | Products | Purchases | Avg price | Paid (24 h rule) | Naive: any dip | Dipped, bounced back | Still down at the end (< 24 h so far) | Avg drop when paid | Hit the cap | Expected cost per purchase (capped) | Break-even commission (capped) | Expected cost (no cap) | Break-even commission (no cap) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 2 days | 53 | 706 | 37161 TL | 1.8% (0.5%–3.4%) | 18.6% (11.8%–24.9%) | 8.6% (4.3%–12.6%) | 8.2% (4.6%–11.5%) | 2076 TL | 100.0% | 0.09 USDC (0.03 USDC–0.17 USDC) | 0.02% (0.00%–0.06%) | 36 TL (6 TL–79 TL) | 0.15% (0.03%–0.32%) |
| 3 days | 51 | 449 | 37712 TL | 3.9% (1.1%–7.4%) | 25.8% (16.3%–36.1%) | 15.1% (8.2%–22.1%) | 6.8% (3.7%–10.0%) | 1933 TL | 100.0% | 0.20 USDC (0.05 USDC–0.37 USDC) | 0.05% (0.01%–0.10%) | 76 TL (16 TL–158 TL) | 0.31% (0.08%–0.62%) |
| 4 days | 51 | 254 | 37536 TL | 5.1% (0.4%–11.0%) | 28.2% (16.9%–40.0%) | 19.2% (10.2%–28.2%) | 3.9% (1.6%–6.3%) | 1808 TL | 100.0% | 0.25 USDC (0.02 USDC–0.55 USDC) | 0.07% (0.00%–0.18%) | 92 TL (16 TL–192 TL) | 0.43% (0.05%–0.94%) |
| 5 days | 51 | 102 | 37401 TL | 4.9% (0.0%–10.8%) | 28.4% (16.7%–41.2%) | 15.7% (7.8%–24.5%) | 7.8% (2.0%–13.7%) | 1400 TL | 100.0% | 0.25 USDC (0.00 USDC–0.54 USDC) | 0.07% (0.00%–0.19%) | 69 TL (0 TL–167 TL) | 0.40% (0.00%–0.99%) |

### mediamarkt only (suspects excluded)

| Horizon | Products | Purchases | Avg price | Paid (24 h rule) | Naive: any dip | Dipped, bounced back | Still down at the end (< 24 h so far) | Avg drop when paid | Hit the cap | Expected cost per purchase (capped) | Break-even commission (capped) | Expected cost (no cap) | Break-even commission (no cap) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 2 days | 25 | 292 | 44242 TL | 1.5% (0.0%–3.4%) | 14.0% (4.5%–24.2%) | 7.0% (0.3%–16.4%) | 5.6% (1.4%–10.7%) | 1142 TL | 80.0% | 0.07 USDC (0.00 USDC–0.16 USDC) | 0.04% (0.00%–0.12%) | 17 TL (0 TL–43 TL) | 0.07% (0.00%–0.17%) |
| 3 days | 21 | 190 | 38245 TL | 5.3% (0.0%–14.3%) | 18.0% (4.8%–33.3%) | 7.4% (0.0%–16.4%) | 5.3% (1.1%–10.1%) | 1307 TL | 90.0% | 0.25 USDC (0.00 USDC–0.69 USDC) | 0.09% (0.00%–0.25%) | 69 TL (0 TL–196 TL) | 0.23% (0.00%–0.56%) |
| 4 days | 21 | 107 | 38259 TL | 4.8% (0.0%–14.3%) | 18.1% (4.8%–34.3%) | 10.5% (0.0%–22.9%) | 2.9% (0.0%–5.7%) | 1622 TL | 100.0% | 0.24 USDC (0.00 USDC–0.71 USDC) | 0.03% (0.00%–0.08%) | 77 TL (0 TL–232 TL) | 0.17% (0.00%–0.52%) |
| 5 days | 21 | 44 | 38249 TL | 4.8% (0.0%–14.3%) | 23.8% (4.8%–42.9%) | 9.5% (0.0%–21.4%) | 9.5% (0.0%–21.4%) | 1615 TL | 100.0% | 0.24 USDC (0.00 USDC–0.71 USDC) | 0.03% (0.00%–0.08%) | 77 TL (0 TL–231 TL) | 0.17% (0.00%–0.51%) |

Amazon: 10 products, 67 deterministic reads (selector since Nov 18); too little data for horizons.
