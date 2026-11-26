// Commission contributions (docs/INTERFACES.md §12). Every minute the policy worker pays
// confirmed affiliate commissions into the pool with `contribute`, from the agent's own USDC
// account, so they raise the value of LP shares without minting new ones.
// The rules are pure functions (tested in contribute.test.ts); Contributor does the I/O.
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Chain, PoolState } from './chain.js';
import { programErrorName } from './chain.js';

export const CONTRIBUTE_EVERY_SECS = 60;

export type AffiliateEvent = {
  id: number;
  order_ref_hash: string;
  store: string;
  commission: number; // kuruş
  status: 'sale_pending' | 'confirmed' | 'reversed';
  created_at: string;
};

export type ContributionRow = { order_ref_hash: string; status: 'sending' | 'sent'; tx_signature: string | null };

export type Todo = { orderRefHash: string; store: string; commission: bigint };

/** The current status of each order: its latest event (by created_at, then id). */
export function latestByOrder(events: AffiliateEvent[]): Map<string, AffiliateEvent> {
  const sorted = [...events].sort((a, b) => a.created_at.localeCompare(b.created_at) || a.id - b.id);
  const latest = new Map<string, AffiliateEvent>();
  for (const e of sorted) latest.set(e.order_ref_hash, e);
  return latest;
}

/** Confirmed commissions that have no contributions row yet, oldest first. */
export function toContribute(events: AffiliateEvent[], done: Set<string>): Todo[] {
  return [...latestByOrder(events).values()]
    .filter((e) => e.status === 'confirmed' && e.commission > 0 && !done.has(e.order_ref_hash))
    .sort((a, b) => a.created_at.localeCompare(b.created_at) || a.id - b.id)
    .map((e) => ({ orderRefHash: e.order_ref_hash, store: e.store, commission: BigInt(e.commission) }));
}

/** Kuruş to micro-USDC at the pool's rate, rounded down: the same conversion `claim` uses. */
export function toMicroUsdc(kurus: bigint, kurusPerUsdc: bigint): bigint {
  if (kurusPerUsdc <= 0n) throw new Error(`bad rate ${kurusPerUsdc}`);
  return (kurus * 1_000_000n) / kurusPerUsdc;
}

/**
 * True when a failed send certainly paid nothing: the program or the preflight simulation rejected
 * it. Anything else (a timeout, a dropped connection) may have landed, so it's not retried.
 */
export function sendWasRejected(e: unknown): boolean {
  if (programErrorName(e)) return true;
  const msg = String((e as { message?: string })?.message ?? '');
  return /Simulation failed|custom program error|insufficient (funds|lamports)|Attempt to debit/i.test(msg);
}

const usdc = (micro: bigint) => (Number(micro) / 1e6).toFixed(2);

export class Contributor {
  constructor(
    private db: SupabaseClient,
    private chain: Pick<Chain, 'pool' | 'agentUsdcAccount' | 'agentUsdcBalance' | 'createAgentUsdcAccount' | 'contribute'>,
    private log: (msg: string) => void = console.log,
  ) {}

  async tick(): Promise<void> {
    const [{ data: events, error: ee }, { data: rows, error: ce }] = await Promise.all([
      this.db.from('affiliate_events').select('id, order_ref_hash, store, commission, status, created_at').order('id').limit(5000),
      this.db.from('contributions').select('order_ref_hash, status, tx_signature'),
    ]);
    if (ee) throw new Error(`affiliate_events: ${ee.message}`);
    if (ce) throw new Error(`contributions: ${ce.message}`);

    const contributed = rows as ContributionRow[];
    for (const r of contributed.filter((r) => r.status === 'sending')) {
      this.log(`! contribute ${r.order_ref_hash.slice(0, 8)}: outcome unknown, not retried. Check the agent's USDC account, then set the row to sent or delete it`);
    }

    const todo = toContribute(events as AffiliateEvent[], new Set(contributed.map((r) => r.order_ref_hash)));
    if (todo.length === 0) return;

    const pool = await this.chain.pool();
    if (pool.totalShares === 0n) {
      this.log(`… contribute: ${todo.length} confirmed commission(s) waiting, the pool has no LP shares yet`);
      return;
    }
    let balance = await this.chain.agentUsdcBalance(pool);
    if (balance === null) {
      const sig = await this.chain.createAgentUsdcAccount(pool);
      this.log(`… contribute: created the agent's USDC account ${this.chain.agentUsdcAccount(pool).toBase58()} (${sig}); send test USDC to it`);
      return;
    }

    for (const t of todo) {
      const amount = toMicroUsdc(t.commission, pool.kurusPerUsdc);
      const tag = `${t.orderRefHash.slice(0, 8)} ${t.store} ${t.commission} kuruş = ${usdc(amount)} USDC`;
      if (amount === 0n) continue; // rounds to nothing; the schema wouldn't take it either
      if (balance < amount) {
        this.log(`… contribute ${tag}: waiting, the agent's USDC account has ${usdc(balance)} (${this.chain.agentUsdcAccount(pool).toBase58()})`);
        continue;
      }

      // The row is the lock: insert it before sending, so nothing can pay this order twice.
      const { error: ie } = await this.db.from('contributions').insert({
        order_ref_hash: t.orderRefHash,
        store: t.store,
        commission: Number(t.commission),
        kurus_per_usdc: Number(pool.kurusPerUsdc),
        amount_usdc: Number(amount),
        status: 'sending',
      });
      if (ie) {
        this.log(`! contribute ${tag}: ${ie.code === '23505' ? 'already taken by another run' : ie.message}`);
        continue;
      }

      let sig: string;
      try {
        sig = await this.chain.contribute(amount, pool);
      } catch (e) {
        if (sendWasRejected(e)) {
          await this.db.from('contributions').delete().eq('order_ref_hash', t.orderRefHash).eq('status', 'sending');
          this.log(`! contribute ${tag}: rejected (${programErrorName(e) ?? (e as Error).message.slice(0, 120)}), will retry`);
        } else {
          this.log(`! contribute ${tag}: outcome unknown (${(e as Error).message.slice(0, 120)}), left as sending`);
        }
        continue;
      }
      balance -= amount;
      const { error: ue } = await this.db
        .from('contributions')
        .update({ status: 'sent', tx_signature: sig, updated_at: new Date().toISOString() })
        .eq('order_ref_hash', t.orderRefHash);
      if (ue) this.log(`! contribute ${tag}: sent ${sig} but the row update failed: ${ue.message}`);
      this.log(`↗ contribute ${tag} into the pool ${sig}`);
    }
  }
}
