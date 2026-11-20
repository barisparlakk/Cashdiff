// Drop-rate analysis for the pitch (TEAM_PLAN Wed 25). Usage: npm run analysis
// For every real-store product and every read, it asks: "if someone had bought it at that read,
// would CashDiff have paid within h days, and how much?", replaying the reads through drops.ts.
//
// Read the output as a FLOOR for the 30-day rate: the data covers only a few days, so each
// horizon only counts purchases with at least h days of data after them. The sample unit is the
// product (many purchase moments of one product are the same price path), and intervals are a
// bootstrap over products. Demo-store and LLM reads are excluded.
import { createClient } from '@supabase/supabase-js';
import { DAY, bootstrapMean, simulatePurchase, type Obs } from './simulate.js';

const HORIZONS = [2, 3, 4, 5]; // 5 days rests on purchases from the first day only
const KURUS_PER_USDC = 4800; // the devnet pool's placeholder rate (INTERFACES open question 3)
const CAP_USDC = 5;
const SPIKE = 1.3; // a read 30%+ above both neighbours that comes back: possibly a misread

type Product = { id: string; store: string; title: string; reads: Obs[]; suspect: boolean };

async function load(): Promise<{ products: Product[]; from: string; to: string }> {
  const db = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } });
  const rows: any[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await db
      .from('price_observations')
      .select('product_id, price, source, observed_at, products!inner(store, title, url)')
      .neq('products.store', 'demo')
      .in('source', ['jsonld', 'embedded'])
      .order('observed_at')
      .range(from, from + 999);
    if (error) throw error;
    rows.push(...data);
    if (data.length < 1000) break;
  }
  const byId = new Map<string, Product>();
  for (const r of rows) {
    const p: Product = byId.get(r.product_id) ?? { id: r.product_id, store: r.products.store, title: r.products.title ?? r.products.url, reads: [], suspect: false };
    p.reads.push({ ts: Math.floor(Date.parse(r.observed_at) / 1000), price: Number(r.price) });
    byId.set(r.product_id, p);
  }
  for (const p of byId.values()) {
    p.suspect = p.reads.some((o, i) => i > 0 && i < p.reads.length - 1 && o.price > SPIKE * p.reads[i - 1].price && o.price > SPIKE * p.reads[i + 1].price);
  }
  return { products: [...byId.values()], from: rows[0]?.observed_at, to: rows.at(-1)?.observed_at };
}

type Mean = ReturnType<typeof bootstrapMean>;
type Row = { n: number; entries: number; paid: Mean; naive: Mean; bounced: Mean; stillDown: Mean; payTl: number; payUsdc: number; capped: number; expUsdc: Mean; breakEven: Mean; expTl: Mean; breakEvenUncapped: Mean; avgPrice: number; examples: Map<string, string> };

function horizon(products: Product[], h: number): Row {
  const perProduct: { paid: number; naive: number; bounced: number; stillDown: number; expUsdc: number; breakEven: number; expTl: number; breakEvenU: number; price: number }[] = [];
  const examples = new Map<string, string>();
  const paidOutcomes: { tl: number; usdc: number }[] = [];
  let entries = 0;
  for (const p of products) {
    const last = p.reads.at(-1)!.ts;
    const starts = p.reads.filter((o) => o.ts <= last - h * DAY);
    if (starts.length === 0) continue;
    let paid = 0, naive = 0, bounced = 0, still = 0, usdc = 0, rel = 0, tl = 0, relU = 0, price = 0;
    for (const s of starts) {
      const r = simulatePurchase(p.reads, s.ts, s.price, h * DAY, { kurusPerUsdc: KURUS_PER_USDC, capUsdc: CAP_USDC * 1e6 });
      entries++;
      price += s.price;
      if (r.naiveDip) naive++;
      if (r.naiveDip && !r.paid && !r.stillDown) bounced++;
      if (r.stillDown) still++;
      if (r.paid) {
        paid++;
        usdc += r.payoutUsdc / 1e6;
        rel += (r.payoutUsdc / 1e6) * KURUS_PER_USDC / s.price; // capped payout as a share of the price
        tl += r.payoutKurus / 100;
        relU += r.payoutKurus / s.price;
        paidOutcomes.push({ tl: r.payoutKurus / 100, usdc: r.payoutUsdc / 1e6 });
        if (!examples.has(p.title)) {
          const when = new Date(s.ts * 1000).toISOString().slice(5, 16).replace('T', ' ');
          examples.set(p.title, `${p.store}: ${p.title.slice(0, 55)}: bought ${when} at ${s.price / 100} TL, paid on ${(s.price - r.payoutKurus) / 100} TL after ${Math.round(r.paidAfterSecs! / 3600)} h`);
        }
      }
    }
    const k = starts.length;
    perProduct.push({ paid: paid / k, naive: naive / k, bounced: bounced / k, stillDown: still / k, expUsdc: usdc / k, breakEven: rel / k, expTl: tl / k, breakEvenU: relU / k, price: price / k / 100 });
  }
  const col = (f: (x: (typeof perProduct)[number]) => number) => perProduct.map(f);
  return {
    n: perProduct.length,
    entries,
    paid: bootstrapMean(col((x) => x.paid)),
    naive: bootstrapMean(col((x) => x.naive)),
    bounced: bootstrapMean(col((x) => x.bounced)),
    stillDown: bootstrapMean(col((x) => x.stillDown)),
    payTl: paidOutcomes.length ? paidOutcomes.reduce((a, b) => a + b.tl, 0) / paidOutcomes.length : 0,
    payUsdc: paidOutcomes.length ? paidOutcomes.reduce((a, b) => a + b.usdc, 0) / paidOutcomes.length : 0,
    capped: paidOutcomes.length ? paidOutcomes.filter((o) => o.usdc >= CAP_USDC).length / paidOutcomes.length : 0,
    expUsdc: bootstrapMean(col((x) => x.expUsdc)),
    breakEven: bootstrapMean(col((x) => x.breakEven)),
    expTl: bootstrapMean(col((x) => x.expTl)),
    breakEvenUncapped: bootstrapMean(col((x) => x.breakEvenU)),
    examples,
    avgPrice: perProduct.reduce((a, b) => a + b.price, 0) / (perProduct.length || 1),
  };
}

const pct = (x: number) => `${(x * 100).toFixed(1)}%`;
const ci = (m: ReturnType<typeof bootstrapMean>, f = pct) => `${f(m.mean)} (${f(m.lo)}–${f(m.hi)})`;

function table(title: string, products: Product[], showExamples = false) {
  console.log(`\n### ${title}\n`);
  console.log('| Horizon | Products | Purchases | Avg price | Paid (24 h rule) | Naive: any dip | Dipped, bounced back | Still down at the end (< 24 h so far) | Avg drop when paid | Hit the cap | Expected cost per purchase (capped) | Break-even commission (capped) | Expected cost (no cap) | Break-even commission (no cap) |');
  console.log('|---|---|---|---|---|---|---|---|---|---|---|---|---|---|');
  let last: Row | null = null;
  for (const h of HORIZONS) {
    const r = horizon(products, h);
    if (r.n === 0) continue;
    last = h === 3 ? r : last;
    const usd = (x: number) => `${x.toFixed(2)} USDC`;
    const tl = (x: number) => `${x.toFixed(0)} TL`;
    const bp = (x: number) => `${(x * 100).toFixed(2)}%`;
    console.log(
      `| ${h} days | ${r.n} | ${r.entries} | ${tl(r.avgPrice)} | ${ci(r.paid)} | ${ci(r.naive)} | ${ci(r.bounced)} | ${ci(r.stillDown)} | ${tl(r.payTl)} | ${pct(r.capped)} | ${ci(r.expUsdc, usd)} | ${ci(r.breakEven, bp)} | ${ci(r.expTl, tl)} | ${ci(r.breakEvenUncapped, bp)} |`,
    );
  }
  if (showExamples && last) {
    console.log(`\nPaid purchases at the 3-day horizon (first one per product), for a manual check:`);
    for (const e of last.examples.values()) console.log(`- ${e}`);
  }
}

const { products, from, to } = await load();
const policyStores = products.filter((p) => p.store === 'vatan' || p.store === 'mediamarkt');
const clean = policyStores.filter((p) => !p.suspect);
console.log(`# CashDiff drop analysis\n`);
console.log(`Data: ${from?.slice(0, 16)} → ${to?.slice(0, 16)} UTC, collector reads about every 8 h (00:17, 08:17, 16:17 TR).`);
console.log(`Products: ${products.length} real-store (${policyStores.length} Vatan/MediaMarkt, ${products.length - policyStores.length} Amazon, data only). Demo-store and LLM reads excluded.`);
console.log(`Payout rule: the agent's own (drops.ts): two reads ≥ 24 h apart below the purchase price, no recovery between; pays on the higher one; cap ${CAP_USDC} USDC = ${(CAP_USDC * KURUS_PER_USDC) / 100} TL at the placeholder rate of ${KURUS_PER_USDC / 100} TL/USDC.`);
console.log(`Every read is a possible purchase moment; a horizon counts only purchases with ≥ h days of data after them. Percentages are averages over products, with 95% bootstrap intervals.`);
console.log(`Uncertain products (a read ${Math.round((SPIKE - 1) * 100)}%+ above both neighbours that comes back, possibly a misread): ${policyStores.filter((p) => p.suspect).map((p) => p.title.slice(0, 40)).join('; ') || 'none'}.`);

table('Vatan + MediaMarkt, all products', policyStores);
table('Vatan + MediaMarkt, uncertain products excluded', clean, true);
for (const store of ['vatan', 'mediamarkt']) table(`${store} only (suspects excluded)`, clean.filter((p) => p.store === store));
const amazon = products.filter((p) => p.store === 'amazon');
console.log(`\nAmazon: ${amazon.length} products, ${amazon.reduce((a, p) => a + p.reads.length, 0)} deterministic reads (selector since Nov 18); too little data for horizons.`);
