// Push on payout (docs/INTERFACES.md §15): when the watcher confirms a claim, one Expo push goes to
// each of the policy owner's phones. A push is a nice-to-have: it never throws, is never retried in a
// loop, and the Refunds screen shows the payout on its next refresh anyway.
import type { SupabaseClient } from '@supabase/supabase-js';

export const EXPO_PUSH_URL = 'https://exp.host/--/api/v2/push/send';
const TIMEOUT_MS = 8000;

export type Refund = {
  policyId: string;
  /** What the shopper paid and the price the claim was paid on, in kuruş. */
  purchasePrice: number;
  paidOnPrice: number;
  /** The payout in micro-USDC. */
  amountUsdc: number;
};

export type PushMessage = {
  to: string;
  title: string;
  body: string;
  data: { type: 'refund'; policy_id: string };
  sound: 'default';
  priority: 'high';
  channelId: 'default';
};

/** "₺12.999,90": the app's own format (mobile `formatKurus`). */
export function formatTl(kurus: number): string {
  const whole = Math.floor(kurus / 100)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `₺${whole},${String(kurus % 100).padStart(2, '0')}`;
}

/** micro-USDC → "4,50", rounded down like every payout number. */
export function formatUsdc(micro: number): string {
  const cents = Math.floor(micro / 10_000);
  return `${Math.floor(cents / 100)},${String(cents % 100).padStart(2, '0')}`;
}

/** The push for one refund. The app is Turkish only for now (mobile `copy.tr`). */
export function refundMessage(token: string, r: Refund): PushMessage {
  const diff = Math.max(0, r.purchasePrice - r.paidOnPrice);
  return {
    to: token,
    title: 'Fiyat düştü',
    body: `${formatTl(diff)} fark, ${formatUsdc(r.amountUsdc)} USDC cüzdanında`,
    data: { type: 'refund', policy_id: r.policyId },
    sound: 'default',
    priority: 'high',
    channelId: 'default',
  };
}

type Ticket = { status: 'ok'; id?: string } | { status: 'error'; message?: string; details?: { error?: string } };

/**
 * The tokens Expo says are gone (`DeviceNotRegistered`), from the tickets of one send.
 * Tickets come back in the same order as the messages.
 */
export function deadTokens(messages: PushMessage[], tickets: Ticket[]): string[] {
  return tickets.flatMap((t, i) => (t?.status === 'error' && t.details?.error === 'DeviceNotRegistered' && messages[i] ? [messages[i].to] : []));
}

export type PushDeps = {
  db: SupabaseClient;
  fetch?: typeof fetch;
  /** Only needed if "enhanced push security" is turned on in the Expo project. */
  accessToken?: string;
  log?: (msg: string) => void;
};

/** Sends the refund push to every phone of the policy's owner. Never throws. */
export async function sendRefundPush(r: Refund, deps: PushDeps): Promise<void> {
  const log = deps.log ?? console.log;
  try {
    const { data: policy, error: pe } = await deps.db.from('policies').select('user_id').eq('id', r.policyId).maybeSingle();
    if (pe || !policy) return log(`! push ${r.policyId.slice(0, 8)}: policy owner: ${pe?.message ?? 'not found'}`);
    const { data: rows, error: te } = await deps.db.from('push_tokens').select('expo_token').eq('user_id', policy.user_id);
    if (te) return log(`! push ${r.policyId.slice(0, 8)}: tokens: ${te.message}`);
    if (!rows || rows.length === 0) return; // no phone registered: nothing to send

    const messages = rows.map((row) => refundMessage(row.expo_token as string, r));
    const headers: Record<string, string> = { 'Content-Type': 'application/json', Accept: 'application/json' };
    if (deps.accessToken) headers.Authorization = `Bearer ${deps.accessToken}`;
    const res = await (deps.fetch ?? fetch)(EXPO_PUSH_URL, {
      method: 'POST',
      headers,
      body: JSON.stringify(messages),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    const body = (await res.json().catch(() => null)) as { data?: Ticket[] } | null;
    if (!res.ok || !Array.isArray(body?.data)) return log(`! push ${r.policyId.slice(0, 8)}: Expo answered ${res.status}`);

    const dead = deadTokens(messages, body.data);
    if (dead.length > 0) {
      const { error } = await deps.db.from('push_tokens').delete().in('expo_token', dead);
      if (error) log(`! push: delete ${dead.length} dead token(s): ${error.message}`);
    }
    const failed = body.data.filter((t) => t?.status === 'error').length;
    log(`🔔 push ${r.policyId.slice(0, 8)}: ${messages.length - failed}/${messages.length} sent${dead.length ? `, ${dead.length} dead token(s) removed` : ''}`);
  } catch (e) {
    log(`! push ${r.policyId.slice(0, 8)}: ${(e as Error).message.slice(0, 200)}`);
  }
}
