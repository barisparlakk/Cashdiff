// Where results go: Supabase (normal runs) or a local JSONL file (--dry-run, or no Supabase env).
import { appendFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { ExtractedPrice } from './jsonld.js';

export type ProductRow = { url: string; product_hash: string; store: string };
export type PriceSource = 'jsonld' | 'embedded' | 'llm';
export type Failure = { stage: 'robots' | 'http' | 'parse'; http_status: number | null; error: string };
export type RunStats = { started_at: string; finished_at: string; total: number; ok: number; failed: number; by_store: Record<string, { ok: number; failed: number }> };

export interface Sink {
  upsertProducts(rows: ProductRow[]): Promise<Map<string, string>>; // url -> product id
  observation(productId: string, p: ExtractedPrice, source: PriceSource): Promise<number | null>; // row id
  failure(productId: string, f: Failure): Promise<void>;
  run(stats: RunStats): Promise<void>;
}

export class SupabaseSink implements Sink {
  private db: SupabaseClient;
  constructor(url: string, serviceKey: string) {
    this.db = createClient(url, serviceKey, { auth: { persistSession: false } });
  }

  async upsertProducts(rows: ProductRow[]) {
    const { data, error } = await this.db.from('products').upsert(rows, { onConflict: 'url', ignoreDuplicates: false }).select('id, url');
    if (error) throw new Error(`upsert products: ${error.message}`);
    return new Map(data.map((r) => [r.url as string, r.id as string]));
  }

  async observation(productId: string, p: ExtractedPrice, source: PriceSource) {
    const { data, error } = await this.db
      .from('price_observations')
      .insert({
        product_id: productId,
        price: p.price,
        currency: p.currency,
        in_stock: p.inStock,
        seller: p.seller,
        source,
      })
      .select('id')
      .single();
    if (error) throw new Error(`insert observation: ${error.message}`);
    if (p.title) await this.db.from('products').update({ title: p.title }).eq('id', productId).is('title', null);
    return data.id as number;
  }

  async failure(productId: string, f: Failure) {
    const { error } = await this.db.from('fetch_failures').insert({ product_id: productId, ...f });
    if (error) console.error(`insert failure: ${error.message}`);
  }

  async run(stats: RunStats) {
    const { error } = await this.db.from('collector_runs').insert(stats);
    if (error) console.error(`insert run: ${error.message}`);
  }
}

export class JsonlSink implements Sink {
  constructor(private file: string) {
    mkdirSync(dirname(file), { recursive: true });
  }
  private write(type: string, data: object) {
    appendFileSync(this.file, JSON.stringify({ type, at: new Date().toISOString(), ...data }) + '\n');
  }
  async upsertProducts(rows: ProductRow[]) {
    return new Map(rows.map((r) => [r.url, r.product_hash])); // product hash stands in for the id
  }
  async observation(productId: string, p: ExtractedPrice, source: PriceSource) {
    this.write('observation', { product: productId, source, ...p });
    return null;
  }
  async failure(productId: string, f: Failure) {
    this.write('failure', { product: productId, ...f });
  }
  async run(stats: RunStats) {
    this.write('run', stats);
  }
}
