// Jury mode: a judge who installs the app can see a whole payout without the team at the admin
// panel. Off unless JURY_MODE=1. Only demo-store products are touched, never a real store.
//
// For each demo-store policy that went active at least JURY_DROP_AFTER_SECS ago (default 60 s) and
// at most JURY_WINDOW_SECS ago (default 30 min), the demo store's price is lowered to 90% of what
// was paid, in whole 10 TL steps. The drop watcher then sees the drop on two reads and pays, as it
// would for any drop. Once no policy on the product is waiting any more (paid, or out of the
// window), the price goes back to its starting price, but only if it is still a price this mode
// set: a price someone set by hand in the admin panel is left alone.
//
// No state is kept between rounds, so a worker restart can't strand a dropped price.
// The decisions are pure functions (tested in jury.test.ts); JuryMode does the I/O.
import type { SupabaseClient } from '@supabase/supabase-js';

export const STEP_KURUS = 1_000; // 10 TL, the admin slider's step
export const DROP_BPS = 1_000; // 10% below the price paid
export const DEFAULT_DROP_AFTER_SECS = 60;
export const DEFAULT_WINDOW_SECS = 30 * 60;
export const REMEMBER_SECS = 6 * 60 * 60; // how far back a price is recognised as one this mode set

export type JuryPolicy = { slug: string; purchasePrice: number; createdMs: number; status: string };
export type DemoProduct = { id: string; slug: string; price: number; basePrice: number };
export type JuryAction = { productId: string; slug: string; price: number; why: 'drop' | 'restore' };

/** 90% of the price paid, rounded down to 10 TL, never below 30% of the starting price. */
export function juryPrice(purchasePrice: number, basePrice: number): number {
  const target = Math.floor((purchasePrice * (10_000 - DROP_BPS)) / 10_000 / STEP_KURUS) * STEP_KURUS;
  const floor = Math.ceil((basePrice * 0.3) / STEP_KURUS) * STEP_KURUS;
  return Math.max(target, floor);
}

/** The demo-store URL's product slug (`/products/<slug>`), or null. */
export function slugFromUrl(url: string): string | null {
  try {
    const m = new URL(url).pathname.match(/^\/products\/([^/]+)\/?$/);
    return m ? decodeURIComponent(m[1]) : null;
  } catch {
    return null;
  }
}

/** What to change in the demo store this round. */
export function juryActions(
  policies: JuryPolicy[],
  products: DemoProduct[],
  nowMs: number,
  dropAfterSecs = DEFAULT_DROP_AFTER_SECS,
  windowSecs = DEFAULT_WINDOW_SECS,
): JuryAction[] {
  const out: JuryAction[] = [];
  for (const p of products) {
    const mine = policies.filter((x) => x.slug === p.slug);
    const waiting = mine.filter((x) => {
      const age = (nowMs - x.createdMs) / 1000;
      return x.status === 'active' && age >= dropAfterSecs && age <= windowSecs;
    });
    const targets = waiting.map((x) => juryPrice(x.purchasePrice, p.basePrice)).filter((t, i) => t < waiting[i].purchasePrice);
    if (targets.length > 0) {
      const target = Math.min(...targets);
      if (p.price > target) out.push({ productId: p.id, slug: p.slug, price: target, why: 'drop' });
      continue;
    }
    // Nobody waits on this product: put back a price this mode set, and only such a price.
    const soonActive = mine.some((x) => x.status === 'active' && (nowMs - x.createdMs) / 1000 < dropAfterSecs);
    const ours = mine.some((x) => juryPrice(x.purchasePrice, p.basePrice) === p.price);
    if (!soonActive && p.price !== p.basePrice && ours) out.push({ productId: p.id, slug: p.slug, price: p.basePrice, why: 'restore' });
  }
  return out;
}

export class JuryMode {
  constructor(
    private db: SupabaseClient,
    private log: (msg: string) => void = console.log,
    private dropAfterSecs = DEFAULT_DROP_AFTER_SECS,
    private windowSecs = DEFAULT_WINDOW_SECS,
  ) {}

  static fromEnv(db: SupabaseClient, env: Record<string, string | undefined> = process.env): JuryMode | null {
    if (env.JURY_MODE !== '1') return null;
    const n = (v: string | undefined, d: number) => (v && Number.isFinite(Number(v)) && Number(v) > 0 ? Number(v) : d);
    return new JuryMode(db, console.log, n(env.JURY_DROP_AFTER_SECS, DEFAULT_DROP_AFTER_SECS), n(env.JURY_WINDOW_SECS, DEFAULT_WINDOW_SECS));
  }

  get settings() {
    return `drop after ${this.dropAfterSecs}s, window ${Math.round(this.windowSecs / 60)} min`;
  }

  async tick(nowMs = Date.now()): Promise<void> {
    const since = new Date(nowMs - REMEMBER_SECS * 1000).toISOString();
    const { data: pol, error: e1 } = await this.db
      .from('policies')
      .select('purchase_price, created_at, status, products(url)')
      .eq('store', 'demo')
      .gte('created_at', since);
    if (e1) throw new Error(`jury policies: ${e1.message}`);
    const policies: JuryPolicy[] = [];
    for (const r of (pol ?? []) as any[]) {
      const url = Array.isArray(r.products) ? r.products[0]?.url : r.products?.url;
      const slug = url ? slugFromUrl(url) : null;
      if (slug) policies.push({ slug, purchasePrice: Number(r.purchase_price), createdMs: Date.parse(r.created_at), status: r.status });
    }
    if (policies.length === 0) return;

    const { data: prods, error: e2 } = await this.db.from('demo_products').select('id, slug, price, base_price');
    if (e2) throw new Error(`jury products: ${e2.message}`);
    const products: DemoProduct[] = ((prods ?? []) as any[]).map((p) => ({ id: p.id, slug: p.slug, price: Number(p.price), basePrice: Number(p.base_price) }));

    for (const a of juryActions(policies, products, nowMs, this.dropAfterSecs, this.windowSecs)) {
      const { error } = await this.db.from('demo_products').update({ price: a.price, updated_at: new Date(nowMs).toISOString() }).eq('id', a.productId);
      if (error) this.log(`! jury ${a.why} ${a.slug}: ${error.message}`);
      else this.log(`jury: ${a.why === 'drop' ? 'lowered' : 'restored'} ${a.slug} to ${(a.price / 100).toFixed(2)} TL`);
    }
  }
}
