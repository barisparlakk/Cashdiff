// Transaction confirmation over plain HTTP. web3.js confirms through a websocket subscription,
// and when that socket drops mid-confirmation it can log "signatureUnsubscribe error" in a tight
// loop until Node runs out of memory (the policy worker crashed that way on 2026-12-01).
// Polling getSignatureStatuses never opens a websocket, so that can't happen here.
import {
  Connection,
  TransactionExpiredBlockheightExceededError,
  TransactionExpiredTimeoutError,
  type Commitment,
  type RpcResponseAndContext,
  type SignatureResult,
  type SignatureStatus,
  type TransactionConfirmationStrategy,
  type TransactionSignature,
} from '@solana/web3.js';

export type StatusRpc = Pick<Connection, 'getSignatureStatuses' | 'getBlockHeight'>;

export type PollOptions = {
  commitment: Commitment;
  timeoutMs: number;
  /** Stop early once the chain is past this block height (the blockhash-based strategy). */
  lastValidBlockHeight?: number;
  abortSignal?: AbortSignal;
  intervalMs?: number;
};

const LEVEL: Record<string, number> = { processed: 0, recent: 0, confirmed: 1, single: 1, singleGossip: 1, finalized: 2, root: 2, max: 2 };

/** True when the status has reached the commitment that was asked for. */
export function reached(status: SignatureStatus, commitment: Commitment): boolean {
  // Old nodes leave confirmationStatus out; confirmations === null then means rooted.
  const level = status.confirmationStatus ? LEVEL[status.confirmationStatus] : status.confirmations === null ? 2 : 0;
  return level >= (LEVEL[commitment] ?? 2);
}

/**
 * Polls until the transaction reaches the commitment, then returns its result (value.err is set
 * if it landed but failed). Poll errors are retried until the deadline, which is a timer racing
 * the loop, so a hung request can't stall the caller. At the deadline it throws web3.js's
 * TransactionExpiredTimeoutError ("unknown if it succeeded"), the same as the websocket path.
 */
export async function pollConfirmation(rpc: StatusRpc, signature: string, opts: PollOptions): Promise<RpcResponseAndContext<SignatureResult>> {
  const interval = opts.intervalMs ?? 1000;
  let done = false;
  let timer: NodeJS.Timeout | undefined;
  const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

  const deadline = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new TransactionExpiredTimeoutError(signature, opts.timeoutMs / 1000)), opts.timeoutMs);
  });
  const aborted = new Promise<never>((_, reject) => {
    const s = opts.abortSignal;
    if (!s) return;
    if (s.aborted) reject(s.reason);
    else s.addEventListener('abort', () => reject(s.reason), { once: true });
  });

  const loop = async (): Promise<RpcResponseAndContext<SignatureResult>> => {
    while (!done) {
      try {
        // Height first: a transaction that landed by this height shows up in the status read after it.
        const height = opts.lastValidBlockHeight != null ? await rpc.getBlockHeight(opts.commitment) : null;
        const res = await rpc.getSignatureStatuses([signature]);
        const status = res.value[0];
        if (status && reached(status, opts.commitment)) return { context: res.context, value: { err: status.err } };
        if (!status && height != null && height > opts.lastValidBlockHeight!) throw new TransactionExpiredBlockheightExceededError(signature);
      } catch (e) {
        if (e instanceof TransactionExpiredBlockheightExceededError) throw e;
        // A dropped connection or a rate limit: keep trying until the deadline.
      }
      await sleep(interval);
    }
    return new Promise<never>(() => {}); // the deadline or the abort already settled the race
  };

  try {
    return await Promise.race([loop(), deadline, aborted]);
  } finally {
    done = true;
    clearTimeout(timer);
  }
}

/** A Connection whose confirmTransaction polls over HTTP instead of subscribing over a websocket. */
export class HttpConfirmConnection extends Connection {
  override async confirmTransaction(
    strategy: TransactionConfirmationStrategy | TransactionSignature,
    commitment?: Commitment,
  ): Promise<RpcResponseAndContext<SignatureResult>> {
    const level = commitment ?? this.commitment ?? 'finalized';
    if (typeof strategy === 'string') {
      // The same limits web3.js uses for a bare signature.
      return pollConfirmation(this, strategy, { commitment: level, timeoutMs: level === 'finalized' ? 60_000 : 30_000 });
    }
    return pollConfirmation(this, strategy.signature, {
      commitment: level,
      timeoutMs: 90_000,
      lastValidBlockHeight: 'lastValidBlockHeight' in strategy ? strategy.lastValidBlockHeight : undefined,
      abortSignal: strategy.abortSignal,
    });
  }
}
