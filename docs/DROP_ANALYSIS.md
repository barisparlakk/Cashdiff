# Drop analysis

If someone buys one of these products, how often would CashDiff pay within 30 days, what would it cost, and how much of the price drop would the shopper get back? We replay the collected store prices through the agent's own payout rules. Re-run with `cd agent && npm run analysis` (needs the Supabase credentials in `agent/.env`).

## Results (Dec 22)

Vatan + MediaMarkt, all products. Percentages are averages over products, with 95% bootstrap intervals. Cost is the payout per purchase as a share of the purchase price, counting the purchases that pay nothing.

| Horizon | Purchases paid | Cost with 5 USDC cap | Cost without cap |
|---|---|---|---|
| 3 days | 6.2% (4.8–8.1%) | 0.08% (0.06–0.11%) | 0.49% (0.37–0.61%) |
| 7 days | 19.1% (15.0–24.3%) | 0.25% (0.18–0.35%) | 1.45% (1.08–1.87%) |
| 14 days | 31.6% (25.0–39.7%) | 0.40% (0.28–0.55%) | 2.40% (1.74–3.08%) |
| 21 days | 35.9% (28.4–44.8%) | 0.44% (0.31–0.60%) | 2.70% (2.00–3.59%) |
| **30 days** | **42.6% (34.0–53.5%)** | **0.52% (0.38–0.72%)** | **3.27% (2.44–4.41%)** |

Within 30 days, about 43% of purchases are paid. The 30-day row covers 80 products and 1,842 purchases.

The 5 USDC cap keeps the cost at about 0.5% of the price, but it covers only about 9% of the average price drop (total paid ÷ total drop, over paid purchases). Averaged per product the share is about 27%, because large drops hit the cap and dominate the pooled figure.

Without the cap the cost is 3.27% of the price (2.44–4.41%), above the 1–3% commission we assume. The lower end of that interval is still inside the range.

## Cap comparison

The cap changes what a paid purchase receives, not which purchases are paid. "Drop covered" is the pooled figure.

**30 days** (42.6% of purchases paid)

| Cap | Cost as % of price | Share of the drop covered |
|---|---|---|
| 5 USDC | 0.52% (0.38–0.72%) | 8.6% |
| 10 USDC | 0.93% (0.67–1.28%) | 16.3% |
| 20 USDC | 1.55% (1.13–2.15%) | 30.6% |
| 40 USDC | 2.41% (1.76–3.28%) | 54.4% |
| No cap | 3.27% (2.44–4.41%) | 100% |

**14 days** (31.6% of purchases paid)

| Cap | Cost as % of price | Share of the drop covered |
|---|---|---|
| 5 USDC | 0.40% (0.28–0.55%) | 8.4% |
| 10 USDC | 0.69% (0.49–0.93%) | 16.0% |
| 20 USDC | 1.13% (0.81–1.50%) | 29.7% |
| 40 USDC | 1.72% (1.25–2.23%) | 51.8% |
| No cap | 2.40% (1.74–3.08%) | 100% |

## Black Friday check (14 days)

| Purchases made | Products | Purchases | Paid | Cost with 5 USDC cap | Cost without cap |
|---|---|---|---|---|---|
| Nov 14–26 | 84 | 3,061 | 34.6% (26.5–44.4%) | 0.44% (0.30–0.62%) | 2.76% (1.87–3.71%) |
| From Dec 1 | 79 | 1,325 | 32.8% (24.0–42.1%) | 0.42% (0.22–0.66%) | 2.27% (1.50–3.22%) |

Every 14-day window in the first group includes Black Friday (Nov 27). The intervals overlap widely, so **this data shows no clear Black Friday effect**. The December group covers only purchases made Dec 1–7.

## Limits

- **Data:** 2026-11-14T15:53 → 2026-12-22T05:30 UTC.
- **The 30-day group covers only purchases made Nov 14–22.** Every one of those 30-day windows included Black Friday (Nov 27) and the campaign weeks around it, so this data can't say what a 30-day window without them looks like.
- **Hand-picked basket,** mostly electronics. It is not a random sample of what people buy.
- **Wide intervals:** they come from a bootstrap over products (n ≈ 80–85), because many purchase moments of one product share one price path.
- **Commission rates (1–3%) are an assumption,** not confirmed with any store or affiliate network.
- **Reads every ~8 h** (00:17, 08:17, 16:17 TR), so shorter dips and recoveries are invisible.
- **Rate and cap:** 51.45 TL/USDC (the devnet pool's rate on Dec 22) for every purchase, so the 5 USDC cap is 257.25 TL.
- **Uncertain products:** eight products have a read 30%+ above both neighbours that then comes back, possibly a misread. The headline includes them. Without them, 30 days gives 44.7% paid, 0.47% cost with the cap and 3.32% without.
- **Demo-store and LLM reads are excluded.** Amazon is collected but left out, because an Amazon purchase can't be protected.

## Method

- **Simulated purchases:** every collector read of a Vatan or MediaMarkt product is a possible purchase moment, at that read's price.
- **The agent's own payout rules:** the reads after that moment are replayed through `agent/src/drops.ts`, the code the agent pays with (`agent/src/simulate.ts`):
  - attest a read to start or complete a pair;
  - close attestations when the price recovers;
  - pay when two reads at least 24 h apart are both below the purchase price, with no recovery between them;
  - pay on the higher of the two, up to the cap.
- **Horizons:** 3, 7, 14, 21 and 30 days. A horizon counts only purchases with at least that many days of data after them.
- **Cost as % of price:** the payout divided by the purchase price, averaged within each product and then over products. "With cap" is the capped USDC payout converted back to lira; "without cap" is the full difference, which is also the break-even commission.
- **Share of the drop covered,** over paid purchases only, where the drop is the purchase price minus the higher attested price:
  - **pooled:** total capped payout ÷ total drop;
  - **per product:** the same ratio within each product that has a paid purchase, averaged over those products.
- **Cap table:** the same replay with caps of 5, 10, 20 and 40 USDC and no cap, at 14 and 30 days.
- **Date split:** the 14-day horizon, grouped by purchase date (Nov 14–26 and from Dec 1). Purchases from Nov 27–30 are in neither group.
- **Tests:** `simulate.test.ts` checks the edge cases: a dip seen 23 h apart doesn't pay, a dip seen 25 h apart pays, night-price swings never pay, and the cap applies.

## Full output (Dec 22)

Data: 2026-11-14T15:53 → 2026-12-22T05:30 UTC, collector reads about every 8 h (00:17, 08:17, 16:17 TR).
Products: 96 real-store (86 Vatan/MediaMarkt, 10 Amazon, data only). Demo-store and LLM reads excluded.
Payout rule: the agent's own (drops.ts): two reads ≥ 24 h apart below the purchase price, no recovery between; pays on the higher one; cap 5 USDC = 257.25 TL at the pool's rate of 51.45 TL/USDC (Dec 22).
Every read is a possible purchase moment; a horizon counts only purchases with ≥ h days of data after them. Percentages are averages over products, with 95% bootstrap intervals.
Purchase dates each horizon covers (Vatan + MediaMarkt, UTC):
- 3 days: bought 2026-11-14 to 2026-12-18
- 7 days: bought 2026-11-14 to 2026-12-15
- 14 days: bought 2026-11-14 to 2026-12-07
- 21 days: bought 2026-11-14 to 2026-12-01
- 30 days: bought 2026-11-14 to 2026-11-22

Uncertain products (a read 30%+ above both neighbours that comes back, possibly a misread): Bilicra B-Sport Go Akıllı Saat Yeşil; Bilicra B-Sport Go Akıllı Saat Mavi; Honor Choice Watch 2i Akıllı Saat Beyaz; Honor Choice Watch 2i Akıllı Saat Siyah; PHILIPS HDA150/60 Türk Kahve Makinesi (S; MSI KATANA 15 HX B14WFK-817XTR  DDR5 RTX; SAMSUNG 27" ODYSSEY G5 1Ms 200Hz 2K IPS ; Honor Pad X9a 2.8Ghz 8Gb 128Gb 11.5''-An.

### Vatan + MediaMarkt, all products

| Horizon | Products | Purchases | Avg price | Paid (24 h rule) | Naive: any dip | Dipped, bounced back | Still down at the end (< 24 h so far) | Avg drop when paid | Hit the cap | Expected cost per purchase (capped) | Break-even commission (capped) | Expected cost (no cap) | Break-even commission (no cap) | Drop covered (capped), pooled | Drop covered (capped), per-product mean |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 3 days | 85 | 7013 | 38276 TL | 6.2% (4.8%–8.1%) | 21.4% (17.1%–25.7%) | 7.7% (5.4%–10.0%) | 7.6% (6.0%–9.2%) | 2839 TL | 84.7% | 0.28 USDC (0.21 USDC–0.36 USDC) | 0.08% (0.06%–0.11%) | 179 TL (114 TL–263 TL) | 0.49% (0.37%–0.61%) | 8.2% | 23.0% (16.3%–30.7%) |
| 7 days | 85 | 6485 | 38249 TL | 19.1% (15.0%–24.3%) | 36.2% (29.9%–43.1%) | 11.7% (8.3%–15.1%) | 5.4% (4.1%–6.9%) | 2591 TL | 83.8% | 0.85 USDC (0.66 USDC–1.08 USDC) | 0.25% (0.18%–0.35%) | 491 TL (331 TL–677 TL) | 1.45% (1.08%–1.87%) | 8.8% | 25.8% (19.1%–33.6%) |
| 14 days | 84 | 4985 | 38472 TL | 31.6% (25.0%–39.7%) | 47.5% (40.2%–55.9%) | 13.5% (8.7%–18.1%) | 2.4% (1.6%–3.3%) | 2780 TL | 86.0% | 1.42 USDC (1.09 USDC–1.81 USDC) | 0.40% (0.28%–0.55%) | 877 TL (595 TL–1261 TL) | 2.40% (1.74%–3.08%) | 8.4% | 25.4% (18.4%–35.3%) |
| 21 days | 83 | 3594 | 38039 TL | 35.9% (28.4%–44.8%) | 51.1% (42.6%–59.9%) | 13.7% (8.1%–18.5%) | 1.5% (0.8%–2.4%) | 2904 TL | 84.7% | 1.57 USDC (1.21 USDC–1.98 USDC) | 0.44% (0.31%–0.60%) | 1017 TL (682 TL–1436 TL) | 2.70% (2.00%–3.59%) | 7.8% | 27.4% (19.9%–36.5%) |
| 30 days | 80 | 1842 | 37594 TL | 42.6% (34.0%–53.5%) | 57.3% (48.0%–68.5%) | 12.7% (6.6%–17.9%) | 1.9% (0.8%–3.3%) | 2663 TL | 85.1% | 1.90 USDC (1.49 USDC–2.44 USDC) | 0.52% (0.38%–0.72%) | 1093 TL (723 TL–1651 TL) | 3.27% (2.44%–4.41%) | 8.6% | 26.9% (19.4%–37.2%) |

### Cap comparison

| Horizon | Cap | Paid | Cost as % of price | Share of drop covered, pooled | Share of drop covered, per-product mean |
|---|---|---|---|---|---|
| 14 days | 5 USDC | 31.6% (25.0%–39.7%) | 0.40% (0.28%–0.55%) | 8.4% | 25.4% (18.4%–35.3%) |
| 14 days | 10 USDC | 31.6% (25.0%–39.7%) | 0.69% (0.49%–0.93%) | 16.0% | 37.7% (29.7%–47.5%) |
| 14 days | 20 USDC | 31.6% (25.0%–39.7%) | 1.13% (0.81%–1.50%) | 29.7% | 54.2% (46.1%–63.5%) |
| 14 days | 40 USDC | 31.6% (25.0%–39.7%) | 1.72% (1.25%–2.23%) | 51.8% | 75.3% (67.7%–82.3%) |
| 14 days | no cap | 31.6% (25.0%–39.7%) | 2.40% (1.74%–3.08%) | 100.0% | 100.0% (100.0%–100.0%) |
| 30 days | 5 USDC | 42.6% (34.0%–53.5%) | 0.52% (0.38%–0.72%) | 8.6% | 26.9% (19.4%–37.2%) |
| 30 days | 10 USDC | 42.6% (34.0%–53.5%) | 0.93% (0.67%–1.28%) | 16.3% | 39.9% (31.2%–50.6%) |
| 30 days | 20 USDC | 42.6% (34.0%–53.5%) | 1.55% (1.13%–2.15%) | 30.6% | 56.5% (47.7%–66.2%) |
| 30 days | 40 USDC | 42.6% (34.0%–53.5%) | 2.41% (1.76%–3.28%) | 54.4% | 77.7% (70.1%–86.0%) |
| 30 days | no cap | 42.6% (34.0%–53.5%) | 3.27% (2.44%–4.41%) | 100.0% | 100.0% (100.0%–100.0%) |

### 14 days by purchase date

| Group | Products | Purchases | Paid | Cost capped % | Cost no cap % |
|---|---|---|---|---|---|
| Bought Nov 14–26 | 84 | 3061 | 34.6% (26.5%–44.4%) | 0.44% (0.30%–0.62%) | 2.76% (1.87%–3.71%) |
| Bought Dec 1 or later | 79 | 1325 | 32.8% (24.0%–42.1%) | 0.42% (0.22%–0.66%) | 2.27% (1.50%–3.22%) |

### Vatan + MediaMarkt, uncertain products excluded

| Horizon | Products | Purchases | Avg price | Paid (24 h rule) | Naive: any dip | Dipped, bounced back | Still down at the end (< 24 h so far) | Avg drop when paid | Hit the cap | Expected cost per purchase (capped) | Break-even commission (capped) | Expected cost (no cap) | Break-even commission (no cap) | Drop covered (capped), pooled | Drop covered (capped), per-product mean |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 3 days | 77 | 6380 | 40571 TL | 6.3% (4.9%–8.0%) | 22.4% (18.5%–26.7%) | 8.2% (6.1%–10.4%) | 7.9% (6.5%–9.3%) | 2823 TL | 84.7% | 0.28 USDC (0.22 USDC–0.35 USDC) | 0.07% (0.05%–0.11%) | 172 TL (121 TL–237 TL) | 0.47% (0.36%–0.58%) | 8.2% | 21.3% (15.1%–30.2%) |
| 7 days | 77 | 5899 | 40547 TL | 20.1% (15.9%–24.5%) | 38.1% (31.7%–44.8%) | 12.4% (9.0%–15.7%) | 5.6% (4.4%–6.8%) | 2611 TL | 84.4% | 0.89 USDC (0.71 USDC–1.08 USDC) | 0.25% (0.15%–0.35%) | 508 TL (368 TL–660 TL) | 1.49% (1.15%–1.87%) | 8.8% | 24.4% (16.9%–33.9%) |
| 14 days | 76 | 4529 | 40841 TL | 33.1% (26.2%–40.0%) | 49.9% (42.3%–58.3%) | 14.4% (9.5%–19.4%) | 2.4% (1.7%–3.3%) | 2789 TL | 87.2% | 1.49 USDC (1.17 USDC–1.81 USDC) | 0.39% (0.27%–0.54%) | 897 TL (605 TL–1227 TL) | 2.46% (1.85%–3.11%) | 8.4% | 23.8% (16.4%–33.0%) |
| 21 days | 75 | 3251 | 40405 TL | 37.4% (28.1%–45.9%) | 53.9% (44.5%–62.0%) | 14.9% (9.0%–21.5%) | 1.6% (0.8%–2.3%) | 2915 TL | 86.1% | 1.65 USDC (1.21 USDC–2.02 USDC) | 0.41% (0.27%–0.55%) | 1043 TL (638 TL–1483 TL) | 2.76% (1.97%–3.43%) | 7.9% | 26.4% (17.6%–36.4%) |
| 30 days | 73 | 1680 | 40754 TL | 44.7% (33.6%–54.5%) | 60.4% (49.6%–69.4%) | 13.7% (7.4%–20.2%) | 2.0% (0.8%–3.4%) | 2750 TL | 86.6% | 2.00 USDC (1.50 USDC–2.43 USDC) | 0.47% (0.32%–0.61%) | 1179 TL (775 TL–1709 TL) | 3.32% (2.21%–4.13%) | 8.4% | 25.1% (17.0%–36.0%) |

Paid purchases at the 3-day horizon (first one per product), for a manual check:
- vatan: Apple Watch SE 3 GPS 40mm Starlight Aluminum Case with : bought 11-21 21:17 at 13499 TL, paid on 13149 TL after 72 h
- vatan: Huawei Watch GT6 41 mm Akıllı Saat Altın: bought 11-16 06:54 at 14999 TL, paid on 12999 TL after 63 h
- vatan: Huawei Watch GT6 Pro 46 mm Akıllı Saat Siyah: bought 12-10 15:38 at 17999 TL, paid on 15499 TL after 70 h
- vatan: Delonghi Magnifica Evo Next ECAM310.80.SB Tam Otomatik : bought 11-26 22:21 at 27999 TL, paid on 25999 TL after 71 h
- mediamarkt: QCY Melobuds N50 Anc Ht12 6 Mikrofonlu 5.4 Bluetooth Kü: bought 11-16 06:55 at 1199 TL, paid on 1050 TL after 35 h
- mediamarkt: DELL Pro 16 Plus PB16250 BTO105-PB16250-UBU FHD+ Ultra : bought 12-07 13:18 at 154359 TL, paid on 150199 TL after 65 h
- mediamarkt: LENOVO V15 Gen4 FHD 83A1003NTXW07 Intel Core i7-1355U 4: bought 12-02 21:18 at 68403.78 TL, paid on 66835.78 TL after 65 h
- mediamarkt: SEAGATE STLV5000200 GameDrive Playstation İçin 5 TB Har: bought 11-29 21:18 at 20052.47 TL, paid on 20012.47 TL after 40 h
- vatan: Acer Aspire Go 16 1.Nesil Core 5 120U-8Gb-512Gb Ssd-16i: bought 11-16 21:18 at 32599 TL, paid on 31999 TL after 49 h
- mediamarkt: SONY DualSense PS5 PC Kablolu ve Kablosuz Oyun Kolu Vol: bought 11-17 19:19 at 6379 TL, paid on 6189 TL after 69 h
- vatan: Asus Tuf Gaming F16 2.Nesil Core 5 210H-RTX3050 6Gb-8Gb: bought 11-20 05:30 at 72349 TL, paid on 67999 TL after 40 h
- vatan: Asus Vivobook 15 3.Nesil Core 5 315-16Gb-512Gb Ssd-15.6: bought 11-16 06:55 at 45719 TL, paid on 44999 TL after 35 h
- mediamarkt: APPLE iPad (A16) Wi-Fi 128 GB Tablet Gümüş MD3Y4TU/A: bought 11-16 06:55 at 30999 TL, paid on 29999 TL after 37 h
- vatan: Asus Vivobook Go 15 Ryzen 5 40-8Gb-512Gb Ssd-15.6inc-W1: bought 11-14 21:18 at 29999 TL, paid on 28499 TL after 69 h
- vatan: Lenovo Ideapad Slim 3 13.Nesil Core i5 13420H-16Gb-512G: bought 11-15 21:18 at 54999 TL, paid on 47999 TL after 45 h
- mediamarkt: APPLE iPhone 13 Pro 6 GB 128 GB Akıllı Telefon Koyu Gri: bought 11-14 21:18 at 44864 TL, paid on 43249 TL after 70 h
- vatan: Lenovo Ideapad Slim 3 13.Nesil Core i7 13620H-16Gb-512G: bought 11-25 13:47 at 59999 TL, paid on 47999 TL after 72 h
- vatan: ASUS 23,8" TUF GAMING VG249Q5R 0.3Ms 200Hz FULL HD IPS : bought 11-26 22:22 at 5599 TL, paid on 4949 TL after 71 h
- mediamarkt: APPLE iPhone 17 Pro Max 512 GB Akıllı Telefon Gümüş MFY: bought 11-21 21:19 at 135899 TL, paid on 127999 TL after 64 h
- vatan: ASUS 27" TUF GAMING VG27AQE5A 0.3Ms 165Hz QHD IPS GAMIN: bought 12-09 08:03 at 10599 TL, paid on 7899 TL after 72 h
- vatan: LG 27" ULTRAGEAR 27G610A-B 1Ms 200Hz QHD IPS GAMING MON: bought 11-17 05:19 at 12079 TL, paid on 10699 TL after 41 h
- vatan: MSI 24.5'' G255F 1Ms(GTG) 180Hz FHD IPS GAMING MONİTÖR: bought 12-03 13:19 at 7659 TL, paid on 4899 TL after 56 h
- mediamarkt: FURY Çanaklı Çanaksız Wi-Fi'li Uydu Alıcısı + Askı Apar: bought 11-29 21:19 at 3703.3 TL, paid on 3698.61 TL after 72 h
- vatan: SAMSUNG 24" ODYSSEY G3 LS24DG302EUXUF 1Ms 180Hz FULL HD: bought 12-10 21:19 at 6599 TL, paid on 5499 TL after 40 h
- vatan: Dreame L40 Ultra Ce Robot Süpürge Beyaz: bought 11-22 05:19 at 25999 TL, paid on 25699 TL after 64 h
- vatan: Roborock Q Revo Curv2 Pro Robot Süpürge: bought 12-01 13:29 at 74999 TL, paid on 62999 TL after 48 h
- vatan: Roborock Q Revo L Pro Beyaz Robot Süpürge: bought 11-25 13:48 at 39999 TL, paid on 36999 TL after 72 h
- vatan: Roborock Qrevo 2 Pro Robot Süpürge: bought 11-25 13:48 at 44999 TL, paid on 41999 TL after 72 h
- vatan: Roborock S9 Beyaz Robot Süpürge: bought 11-18 22:13 at 17999 TL, paid on 15999 TL after 71 h
- vatan: Roborock Saros 20 Siyah Robot Süpürge: bought 12-01 13:29 at 89999 TL, paid on 74999 TL after 48 h
- vatan: Casper Pad M10 Pro 2.2Ghz 8Gb 128Gb 12.2"'2.4K -Android: bought 11-25 13:49 at 16999 TL, paid on 15249 TL after 72 h
- vatan: Casper Via S50 2Ghz 4Gb 128Gb 11"'Fhd -Android Tablet: bought 11-25 13:49 at 8999 TL, paid on 8049 TL after 72 h
- vatan: Honor Pad 10 2.63Ghz 8Gb 256Gb 12.1 inç Android Tablet: bought 11-25 13:49 at 21999 TL, paid on 18999 TL after 72 h
- vatan: Lenovo Idea Tab 2.0Ghz 8Gb 128Gb 11inch 2.5K -Android T: bought 11-25 13:49 at 14999 TL, paid on 12999 TL after 72 h
- vatan: Lenovo Idea Tab Plus 2.2Ghz 8Gb 256Gb 12.1inch' 2.5K- A: bought 11-29 21:21 at 23999 TL, paid on 21999 TL after 72 h
- vatan: iPhone 15 128 Gb Akıllı Telefon Mavi: bought 11-24 05:20 at 61999 TL, paid on 57999 TL after 65 h
- vatan: iPhone 15 128 Gb Akıllı Telefon Siyah: bought 11-25 06:51 at 61999 TL, paid on 57999 TL after 62 h
- vatan: iPhone 16 128 GB Akıllı Telefon Siyah: bought 11-24 05:21 at 79999 TL, paid on 72999 TL after 65 h
- vatan: Samsung Galaxy A27 5G 8/256 GB Akıllı Telefon Siyah: bought 11-17 21:01 at 28499 TL, paid on 25999 TL after 67 h
- vatan: LG OLED65C64 65 inç 165 cm 4K OLED evo Smart TV AI Sihi: bought 11-18 15:19 at 120999.01 TL, paid on 120999 TL after 62 h
- vatan: ONVO 40VQ80F2FA 40inc 102 cm FHD WhaleOS Android Smart : bought 11-14 21:21 at 11299 TL, paid on 10299 TL after 72 h
- vatan: TCL 50C6K 50inc 127 cm 144 Hz QD Miniled 4K UHD Google : bought 11-20 16:23 at 37999 TL, paid on 32139 TL after 53 h
- vatan: TCL 65C6K 65inc 165 cm QD Miniled 4K UHD Google TV,Uydu: bought 11-18 22:15 at 79999 TL, paid on 72999 TL after 71 h
- vatan: TCL 75C6K 75inc 190 cm QD Miniled 4K UHD Google TV,Uydu: bought 11-29 21:23 at 117199 TL, paid on 100999 TL after 72 h
- vatan: Lenovo Ideapad Slim 3 13.Nesil Core i5 13420H-8Gb-512Gb: bought 11-24 21:18 at 36999 TL, paid on 33999 TL after 64 h
- vatan: SAMSUNG 43" LS43FM700UUXUF 4Ms 60Hz 4K SMART Monitör: bought 11-19 21:19 at 17999 TL, paid on 15499 TL after 42 h
- mediamarkt: APPLE MEP64TU/A Watch SE 3 GPS + Cellular 40mm Yıldız I: bought 12-11 05:20 at 35999 TL, paid on 34999 TL after 64 h
- mediamarkt: TECNO Camon 40 Pro 5G 12/256GB Akıllı Telefon Siyah: bought 11-21 14:59 at 28899 TL, paid on 28499 TL after 70 h
- mediamarkt: XIAOMI Redmi 15C 8/256 GB Akıllı Telefon Mint Yeşili: bought 11-21 21:19 at 17399 TL, paid on 17299 TL after 64 h

### vatan only (suspects excluded)

| Horizon | Products | Purchases | Avg price | Paid (24 h rule) | Naive: any dip | Dipped, bounced back | Still down at the end (< 24 h so far) | Avg drop when paid | Hit the cap | Expected cost per purchase (capped) | Break-even commission (capped) | Expected cost (no cap) | Break-even commission (no cap) | Drop covered (capped), pooled | Drop covered (capped), per-product mean |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 3 days | 52 | 4458 | 38563 TL | 6.4% (5.1%–8.3%) | 26.4% (21.5%–31.4%) | 10.7% (7.6%–13.5%) | 9.3% (7.6%–11.0%) | 3286 TL | 96.2% | 0.31 USDC (0.25 USDC–0.40 USDC) | 0.07% (0.05%–0.10%) | 212 TL (152 TL–292 TL) | 0.61% (0.48%–0.77%) | 7.6% | 12.4% (9.2%–16.8%) |
| 7 days | 52 | 4142 | 38538 TL | 21.4% (17.0%–26.7%) | 45.3% (37.4%–53.3%) | 17.0% (12.1%–21.0%) | 6.9% (5.5%–8.5%) | 2956 TL | 92.4% | 1.02 USDC (0.81 USDC–1.28 USDC) | 0.28% (0.18%–0.38%) | 636 TL (466 TL–848 TL) | 1.93% (1.50%–2.46%) | 8.3% | 15.5% (10.5%–22.0%) |
| 14 days | 52 | 3217 | 38302 TL | 37.1% (29.7%–46.3%) | 59.8% (50.2%–69.1%) | 19.6% (13.1%–25.8%) | 3.2% (2.2%–4.3%) | 3037 TL | 93.2% | 1.77 USDC (1.41 USDC–2.24 USDC) | 0.47% (0.31%–0.65%) | 1133 TL (773 TL–1603 TL) | 3.29% (2.52%–4.29%) | 8.1% | 15.9% (10.6%–22.7%) |
| 21 days | 52 | 2328 | 37958 TL | 42.1% (33.0%–54.1%) | 63.5% (52.5%–73.7%) | 19.7% (12.0%–27.2%) | 1.7% (0.7%–2.6%) | 3093 TL | 90.2% | 1.95 USDC (1.52 USDC–2.54 USDC) | 0.48% (0.31%–0.69%) | 1318 TL (827 TL–1928 TL) | 3.64% (2.68%–4.91%) | 7.7% | 18.9% (12.4%–27.5%) |
| 30 days | 51 | 1217 | 37803 TL | 53.4% (42.3%–66.0%) | 74.0% (61.7%–84.9%) | 18.1% (9.8%–26.3%) | 2.5% (0.9%–4.3%) | 2743 TL | 88.8% | 2.45 USDC (1.87 USDC–3.09 USDC) | 0.61% (0.41%–0.83%) | 1474 TL (1010 TL–2112 TL) | 4.44% (3.23%–5.76%) | 8.6% | 21.0% (13.5%–31.0%) |

### mediamarkt only (suspects excluded)

| Horizon | Products | Purchases | Avg price | Paid (24 h rule) | Naive: any dip | Dipped, bounced back | Still down at the end (< 24 h so far) | Avg drop when paid | Hit the cap | Expected cost per purchase (capped) | Break-even commission (capped) | Expected cost (no cap) | Break-even commission (no cap) | Drop covered (capped), pooled | Drop covered (capped), per-product mean |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 3 days | 25 | 1922 | 44749 TL | 6.0% (2.6%–9.7%) | 14.0% (5.9%–22.2%) | 3.0% (0.5%–6.9%) | 4.9% (2.2%–7.8%) | 1639 TL | 55.3% | 0.22 USDC (0.09 USDC–0.36 USDC) | 0.07% (0.01%–0.16%) | 87 TL (18 TL–201 TL) | 0.16% (0.06%–0.29%) | 11.1% | 48.7% (27.4%–71.2%) |
| 7 days | 25 | 1757 | 44726 TL | 17.2% (8.2%–26.8%) | 22.9% (11.1%–34.6%) | 2.9% (0.2%–6.6%) | 2.8% (1.0%–4.7%) | 1575 TL | 60.3% | 0.62 USDC (0.29 USDC–1.00 USDC) | 0.18% (0.04%–0.43%) | 239 TL (81 TL–435 TL) | 0.57% (0.21%–0.95%) | 11.7% | 50.7% (30.1%–74.4%) |
| 14 days | 24 | 1312 | 46340 TL | 24.6% (12.0%–36.7%) | 28.4% (14.2%–41.1%) | 3.1% (0.0%–8.2%) | 0.7% (0.1%–1.4%) | 1818 TL | 63.7% | 0.89 USDC (0.42 USDC–1.35 USDC) | 0.21% (0.06%–0.44%) | 385 TL (113 TL–791 TL) | 0.66% (0.29%–1.05%) | 10.3% | 48.2% (27.1%–71.0%) |
| 21 days | 23 | 923 | 45938 TL | 26.9% (12.4%–40.4%) | 32.1% (14.9%–45.9%) | 3.9% (0.0%–9.9%) | 1.3% (0.0%–2.7%) | 2043 TL | 66.5% | 0.98 USDC (0.40 USDC–1.51 USDC) | 0.25% (0.07%–0.49%) | 423 TL (85 TL–986 TL) | 0.76% (0.28%–1.23%) | 9.0% | 47.7% (26.4%–70.7%) |
| 30 days | 22 | 463 | 47595 TL | 24.5% (9.0%–39.8%) | 28.7% (11.6%–44.4%) | 3.4% (0.0%–8.5%) | 0.8% (0.0%–2.4%) | 2803 TL | 69.4% | 0.98 USDC (0.32 USDC–1.68 USDC) | 0.16% (0.06%–0.27%) | 496 TL (64 TL–1219 TL) | 0.72% (0.20%–1.34%) | 6.9% | 42.6% (17.4%–70.1%) |

Amazon: 10 products, 675 deterministic reads (selector since Nov 18). Left out of the tables above: only Vatan and MediaMarkt are real payout stores, so an Amazon purchase can't be protected.

## History: first pass (Nov 20, 3-day horizon)

*Superseded: the numbers below come from 5.7 days of data and a placeholder rate. Use the Dec 22 results above.*

Question for the pitch: if someone buys one of these products, how often would CashDiff pay, how much, and what commission covers it? Re-run with `cd agent && npm run analysis` (planned again for Thu Nov 26).

### For the deck (Vatan + MediaMarkt, 3-day horizon)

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

### Read these numbers as floors, not 30-day rates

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

### Method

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

### Full output (Nov 20)

Data: 2026-11-14T15:53 → 2026-11-20T05:33 UTC, collector reads about every 8 h (00:17, 08:17, 16:17 TR).
Products: 96 real-store (86 Vatan/MediaMarkt, 10 Amazon, data only). Demo-store and LLM reads excluded.
Payout rule: the agent's own (drops.ts): two reads ≥ 24 h apart below the purchase price, no recovery between; pays on the higher one; cap 5 USDC = 240 TL at the placeholder rate of 48 TL/USDC.
Every read is a possible purchase moment; a horizon counts only purchases with ≥ h days of data after them. Percentages are averages over products, with 95% bootstrap intervals.
Uncertain products (a read 30%+ above both neighbours that comes back, possibly a misread): Bilicra B-Sport Go Akıllı Saat Yeşil; Honor Choice Watch 2i Akıllı Saat Beyaz; Honor Choice Watch 2i Akıllı Saat Siyah; PHILIPS HDA150/60 Türk Kahve Makinesi (S; MSI KATANA 15 HX B14WFK-817XTR  DDR5 RTX; SAMSUNG 27" ODYSSEY G5 1Ms 200Hz 2K IPS ; Honor Pad X9a 2.8Ghz 8Gb 128Gb 11.5''-An.

#### Vatan + MediaMarkt, all products

| Horizon | Products | Purchases | Avg price | Paid (24 h rule) | Naive: any dip | Dipped, bounced back | Still down at the end (< 24 h so far) | Avg drop when paid | Hit the cap | Expected cost per purchase (capped) | Break-even commission (capped) | Expected cost (no cap) | Break-even commission (no cap) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 2 days | 85 | 1096 | 37616 TL | 2.2% (1.1%–3.5%) | 16.9% (11.4%–22.1%) | 7.5% (4.0%–11.6%) | 7.2% (4.5%–10.0%) | 3301 TL | 96.2% | 0.11 USDC (0.05 USDC–0.18 USDC) | 0.08% (0.02%–0.13%) | 72 TL (16 TL–170 TL) | 0.29% (0.12%–0.45%) |
| 3 days | 79 | 702 | 36083 TL | 5.2% (2.5%–8.3%) | 23.3% (16.8%–30.3%) | 11.9% (6.8%–17.4%) | 6.2% (4.1%–8.6%) | 2946 TL | 97.3% | 0.26 USDC (0.13 USDC–0.41 USDC) | 0.10% (0.04%–0.18%) | 153 TL (45 TL–332 TL) | 0.49% (0.24%–0.80%) |
| 4 days | 79 | 396 | 36010 TL | 5.3% (1.5%–9.6%) | 24.3% (16.5%–32.4%) | 15.2% (8.4%–22.0%) | 3.8% (2.0%–6.1%) | 3886 TL | 100.0% | 0.27 USDC (0.08 USDC–0.48 USDC) | 0.05% (0.01%–0.12%) | 207 TL (41 TL–487 TL) | 0.42% (0.13%–0.79%) |
| 5 days | 79 | 160 | 35809 TL | 5.7% (1.3%–10.8%) | 25.9% (17.7%–34.2%) | 12.7% (6.3%–18.4%) | 7.6% (3.2%–13.3%) | 1803 TL | 100.0% | 0.28 USDC (0.06 USDC–0.54 USDC) | 0.06% (0.01%–0.12%) | 103 TL (20 TL–197 TL) | 0.35% (0.06%–0.69%) |

#### Vatan + MediaMarkt, uncertain products excluded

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

#### vatan only (suspects excluded)

| Horizon | Products | Purchases | Avg price | Paid (24 h rule) | Naive: any dip | Dipped, bounced back | Still down at the end (< 24 h so far) | Avg drop when paid | Hit the cap | Expected cost per purchase (capped) | Break-even commission (capped) | Expected cost (no cap) | Break-even commission (no cap) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 2 days | 53 | 706 | 37161 TL | 1.8% (0.5%–3.4%) | 18.6% (11.8%–24.9%) | 8.6% (4.3%–12.6%) | 8.2% (4.6%–11.5%) | 2076 TL | 100.0% | 0.09 USDC (0.03 USDC–0.17 USDC) | 0.02% (0.00%–0.06%) | 36 TL (6 TL–79 TL) | 0.15% (0.03%–0.32%) |
| 3 days | 51 | 449 | 37712 TL | 3.9% (1.1%–7.4%) | 25.8% (16.3%–36.1%) | 15.1% (8.2%–22.1%) | 6.8% (3.7%–10.0%) | 1933 TL | 100.0% | 0.20 USDC (0.05 USDC–0.37 USDC) | 0.05% (0.01%–0.10%) | 76 TL (16 TL–158 TL) | 0.31% (0.08%–0.62%) |
| 4 days | 51 | 254 | 37536 TL | 5.1% (0.4%–11.0%) | 28.2% (16.9%–40.0%) | 19.2% (10.2%–28.2%) | 3.9% (1.6%–6.3%) | 1808 TL | 100.0% | 0.25 USDC (0.02 USDC–0.55 USDC) | 0.07% (0.00%–0.18%) | 92 TL (16 TL–192 TL) | 0.43% (0.05%–0.94%) |
| 5 days | 51 | 102 | 37401 TL | 4.9% (0.0%–10.8%) | 28.4% (16.7%–41.2%) | 15.7% (7.8%–24.5%) | 7.8% (2.0%–13.7%) | 1400 TL | 100.0% | 0.25 USDC (0.00 USDC–0.54 USDC) | 0.07% (0.00%–0.19%) | 69 TL (0 TL–167 TL) | 0.40% (0.00%–0.99%) |

#### mediamarkt only (suspects excluded)

| Horizon | Products | Purchases | Avg price | Paid (24 h rule) | Naive: any dip | Dipped, bounced back | Still down at the end (< 24 h so far) | Avg drop when paid | Hit the cap | Expected cost per purchase (capped) | Break-even commission (capped) | Expected cost (no cap) | Break-even commission (no cap) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 2 days | 25 | 292 | 44242 TL | 1.5% (0.0%–3.4%) | 14.0% (4.5%–24.2%) | 7.0% (0.3%–16.4%) | 5.6% (1.4%–10.7%) | 1142 TL | 80.0% | 0.07 USDC (0.00 USDC–0.16 USDC) | 0.04% (0.00%–0.12%) | 17 TL (0 TL–43 TL) | 0.07% (0.00%–0.17%) |
| 3 days | 21 | 190 | 38245 TL | 5.3% (0.0%–14.3%) | 18.0% (4.8%–33.3%) | 7.4% (0.0%–16.4%) | 5.3% (1.1%–10.1%) | 1307 TL | 90.0% | 0.25 USDC (0.00 USDC–0.69 USDC) | 0.09% (0.00%–0.25%) | 69 TL (0 TL–196 TL) | 0.23% (0.00%–0.56%) |
| 4 days | 21 | 107 | 38259 TL | 4.8% (0.0%–14.3%) | 18.1% (4.8%–34.3%) | 10.5% (0.0%–22.9%) | 2.9% (0.0%–5.7%) | 1622 TL | 100.0% | 0.24 USDC (0.00 USDC–0.71 USDC) | 0.03% (0.00%–0.08%) | 77 TL (0 TL–232 TL) | 0.17% (0.00%–0.52%) |
| 5 days | 21 | 44 | 38249 TL | 4.8% (0.0%–14.3%) | 23.8% (4.8%–42.9%) | 9.5% (0.0%–21.4%) | 9.5% (0.0%–21.4%) | 1615 TL | 100.0% | 0.24 USDC (0.00 USDC–0.71 USDC) | 0.03% (0.00%–0.08%) | 77 TL (0 TL–231 TL) | 0.17% (0.00%–0.51%) |

Amazon: 10 products, 67 deterministic reads (selector since Nov 18); too little data for horizons.
