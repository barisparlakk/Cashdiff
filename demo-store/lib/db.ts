// Demo-store storage. Server-only.
// - With SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY: Supabase tables demo_products / demo_orders
//   (supabase/migrations/20261115000000_demo_store.sql), through the REST API.
// - Without them: a local JSON file in .data/ (for `npm run dev` with no setup).
import 'server-only';
import { randomBytes, randomUUID } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { SEED_PRODUCTS } from './seed';
import type { AffiliateEvent, Order, OrderStatus, Product } from './types';

interface Store {
  listProducts(): Promise<Product[]>;
  getProduct(slug: string): Promise<Product | null>;
  setPrice(id: string, price: number): Promise<Product | null>;
  resetPrices(): Promise<void>;
  insertOrder(order: Order): Promise<void>;
  getOrder(orderNo: string): Promise<Order | null>;
  listOrders(limit: number): Promise<Order[]>;
  setOrderStatus(orderNo: string, status: OrderStatus): Promise<Order | null>;
  affiliateEvents(orderRefHashes: string[]): Promise<AffiliateEvent[]>;
  insertAffiliateEvent(e: AffiliateEvent): Promise<void>;
}

const now = () => new Date().toISOString();

function seedRows(): Product[] {
  return SEED_PRODUCTS.map((p, i) => ({
    ...p,
    id: randomUUID(),
    base_price: p.price,
    in_stock: true,
    sort: i,
    updated_at: now(),
  }));
}

// ---------------------------------------------------------------------------
// Supabase (REST, service-role key; RLS on these tables has no policies)

class SupabaseStore implements Store {
  constructor(private url: string, private key: string) {}

  private async req<T>(path: string, init: RequestInit = {}): Promise<T> {
    const res = await fetch(`${this.url}/rest/v1/${path}`, {
      ...init,
      cache: 'no-store',
      headers: {
        apikey: this.key,
        Authorization: `Bearer ${this.key}`,
        'Content-Type': 'application/json',
        Prefer: 'return=representation',
        ...(init.headers ?? {}),
      },
    });
    const text = await res.text();
    if (!res.ok) throw new Error(`supabase ${init.method ?? 'GET'} ${path.split('?')[0]}: ${res.status} ${text}`);
    // "Prefer: return=minimal" answers 201/204 with an empty body.
    return (text ? JSON.parse(text) : null) as T;
  }

  async listProducts() {
    let rows = await this.req<Product[]>('demo_products?select=*&order=sort');
    if (rows.length === 0) {
      await this.req('demo_products?on_conflict=slug', {
        method: 'POST',
        headers: { Prefer: 'resolution=ignore-duplicates,return=minimal' },
        body: JSON.stringify(seedRows()),
      });
      rows = await this.req<Product[]>('demo_products?select=*&order=sort');
    }
    return rows;
  }
  async getProduct(slug: string) {
    await this.listProducts(); // seeds on first use
    const rows = await this.req<Product[]>(`demo_products?select=*&slug=eq.${encodeURIComponent(slug)}`);
    return rows[0] ?? null;
  }
  async setPrice(id: string, price: number) {
    const rows = await this.req<Product[]>(`demo_products?id=eq.${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify({ price, updated_at: now() }),
    });
    return rows[0] ?? null;
  }
  async resetPrices() {
    for (const p of await this.listProducts()) {
      if (p.price !== p.base_price) await this.setPrice(p.id, p.base_price);
    }
  }
  async insertOrder(order: Order) {
    await this.req('demo_orders', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify(order) });
  }
  async getOrder(orderNo: string) {
    const rows = await this.req<Order[]>(`demo_orders?select=*&order_no=eq.${encodeURIComponent(orderNo)}`);
    return rows[0] ?? null;
  }
  async listOrders(limit: number) {
    return this.req<Order[]>(`demo_orders?select=*&order=created_at.desc&limit=${limit}`);
  }
  async setOrderStatus(orderNo: string, status: OrderStatus) {
    const rows = await this.req<Order[]>(`demo_orders?order_no=eq.${encodeURIComponent(orderNo)}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    return rows[0] ?? null;
  }
  async affiliateEvents(orderRefHashes: string[]) {
    if (orderRefHashes.length === 0) return [];
    return this.req<AffiliateEvent[]>(
      `affiliate_events?select=order_ref_hash,store,sale_amount,commission,status,created_at&order_ref_hash=in.(${orderRefHashes.join(',')})`,
    );
  }
  async insertAffiliateEvent(e: AffiliateEvent) {
    await this.req('affiliate_events', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify(e) });
  }
}

// ---------------------------------------------------------------------------
// Local JSON file (single dev process; not for Vercel, whose filesystem is read-only)

type FileData = { products: Product[]; orders: Order[]; affiliate_events?: AffiliateEvent[] };

class FileStore implements Store {
  private file = join(process.cwd(), '.data', 'store.json');

  private load(): FileData {
    try {
      return JSON.parse(readFileSync(this.file, 'utf8')) as FileData;
    } catch {
      const data = { products: seedRows(), orders: [] };
      this.save(data);
      return data;
    }
  }
  private save(data: FileData) {
    mkdirSync(join(process.cwd(), '.data'), { recursive: true });
    writeFileSync(this.file, JSON.stringify(data, null, 2));
  }

  async listProducts() {
    return [...this.load().products].sort((a, b) => a.sort - b.sort);
  }
  async getProduct(slug: string) {
    return this.load().products.find((p) => p.slug === slug) ?? null;
  }
  async setPrice(id: string, price: number) {
    const data = this.load();
    const p = data.products.find((x) => x.id === id);
    if (!p) return null;
    p.price = price;
    p.updated_at = now();
    this.save(data);
    return p;
  }
  async resetPrices() {
    const data = this.load();
    for (const p of data.products) if (p.price !== p.base_price) Object.assign(p, { price: p.base_price, updated_at: now() });
    this.save(data);
  }
  async insertOrder(order: Order) {
    const data = this.load();
    data.orders.push(order);
    this.save(data);
  }
  async getOrder(orderNo: string) {
    return this.load().orders.find((o) => o.order_no === orderNo) ?? null;
  }
  async listOrders(limit: number) {
    return [...this.load().orders].sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, limit);
  }
  async setOrderStatus(orderNo: string, status: OrderStatus) {
    const data = this.load();
    const o = data.orders.find((x) => x.order_no === orderNo);
    if (!o) return null;
    o.status = status;
    this.save(data);
    return o;
  }
  async affiliateEvents(orderRefHashes: string[]) {
    return (this.load().affiliate_events ?? []).filter((e) => orderRefHashes.includes(e.order_ref_hash));
  }
  async insertAffiliateEvent(e: AffiliateEvent) {
    const data = this.load();
    (data.affiliate_events ??= []).push(e);
    this.save(data);
  }
}

// ---------------------------------------------------------------------------

let store: Store | null = null;

export function db(): Store {
  if (store) return store;
  const { SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, VERCEL } = process.env;
  if (SUPABASE_URL && SUPABASE_SERVICE_ROLE_KEY) {
    store = new SupabaseStore(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
  } else if (VERCEL) {
    throw new Error('demo-store on Vercel needs SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY');
  } else {
    store = new FileStore();
  }
  return store;
}

export function storageKind(): 'supabase' | 'file' {
  return process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY ? 'supabase' : 'file';
}

/** Place an order at the product's current price (read on the server, never from the request). */
export async function placeOrder(slug: string, affiliate: string | null): Promise<Order | null> {
  const product = await db().getProduct(slug);
  if (!product || !product.in_stock) return null;
  const order: Order = {
    id: randomUUID(),
    order_no: 'DM-' + randomBytes(4).readUInt32BE().toString().padStart(10, '0'),
    product_id: product.id,
    product_slug: product.slug,
    product_name: product.name,
    price: product.price,
    currency: 'TRY',
    affiliate,
    status: 'placed',
    created_at: now(),
  };
  await db().insertOrder(order);
  // The mock affiliate network sees the sale (only for ?aff=cashdiff orders).
  const { syncOrders } = await import('./affiliate');
  await syncOrders([order]);
  return order;
}
