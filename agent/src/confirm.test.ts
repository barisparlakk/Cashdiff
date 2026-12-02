import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TransactionExpiredBlockheightExceededError, TransactionExpiredTimeoutError, type SignatureStatus } from '@solana/web3.js';
import { HttpConfirmConnection, pollConfirmation, reached, type StatusRpc } from './confirm.js';
import { sendWasRejected } from './contribute.js';

const SIG = 'sig1';
const st = (confirmationStatus: SignatureStatus['confirmationStatus'], err: SignatureStatus['err'] = null): SignatureStatus => ({
  slot: 1,
  confirmations: confirmationStatus === 'finalized' ? null : 0,
  err,
  confirmationStatus,
});

/** A fake RPC that answers each poll from a script: a status, null (not seen yet) or an Error to throw. */
function fakeRpc(script: (SignatureStatus | null | Error | 'hang')[], heights: number[] = []) {
  const calls = { statuses: 0, heights: 0 };
  const rpc = {
    async getSignatureStatuses() {
      const step = script[Math.min(calls.statuses++, script.length - 1)];
      if (step === 'hang') return new Promise(() => {});
      if (step instanceof Error) throw step;
      return { context: { slot: 42 }, value: [step] };
    },
    async getBlockHeight() {
      return heights[Math.min(calls.heights++, heights.length - 1)];
    },
  } as unknown as StatusRpc;
  return { rpc, calls };
}

const fast = { commitment: 'confirmed' as const, timeoutMs: 200, intervalMs: 5 };

test('reached: compares confirmation levels', () => {
  assert.equal(reached(st('processed'), 'confirmed'), false);
  assert.equal(reached(st('confirmed'), 'confirmed'), true);
  assert.equal(reached(st('finalized'), 'confirmed'), true);
  assert.equal(reached(st('confirmed'), 'finalized'), false);
  // Old nodes: no confirmationStatus, confirmations null means rooted.
  assert.equal(reached({ slot: 1, confirmations: null, err: null }, 'finalized'), true);
  assert.equal(reached({ slot: 1, confirmations: 3, err: null }, 'confirmed'), false);
});

test('waits past null and processed until confirmed', async () => {
  const { rpc, calls } = fakeRpc([null, st('processed'), st('confirmed')]);
  const res = await pollConfirmation(rpc, SIG, fast);
  assert.deepEqual(res, { context: { slot: 42 }, value: { err: null } });
  assert.equal(calls.statuses, 3);
});

test('returns the error of a transaction that landed but failed', async () => {
  const err = { InstructionError: [0, { Custom: 6003 }] };
  const { rpc } = fakeRpc([st('confirmed', err)]);
  const res = await pollConfirmation(rpc, SIG, fast);
  assert.deepEqual(res.value, { err });
});

test('keeps polling through fetch errors', async () => {
  const { rpc } = fakeRpc([new TypeError('fetch failed'), new Error('read ECONNRESET'), st('confirmed')]);
  const res = await pollConfirmation(rpc, SIG, fast);
  assert.equal(res.value.err, null);
});

test('times out with the web3.js "unknown outcome" error, which is not retried', async () => {
  const { rpc } = fakeRpc([null]);
  const e = await pollConfirmation(rpc, SIG, { ...fast, timeoutMs: 50 }).catch((e) => e);
  assert.ok(e instanceof TransactionExpiredTimeoutError);
  assert.match(e.message, /not confirmed in 0\.05 seconds\. It is unknown if it succeeded/);
  assert.notEqual(e.name, 'TimeoutError'); // Anchor resends on that name
  assert.equal(sendWasRejected(e), false); // contribute leaves the row as "sending"
});

test('a request that never answers still ends at the deadline', async () => {
  const { rpc } = fakeRpc(['hang']);
  const started = Date.now();
  const e = await pollConfirmation(rpc, SIG, { ...fast, timeoutMs: 50 }).catch((e) => e);
  assert.ok(e instanceof TransactionExpiredTimeoutError);
  assert.ok(Date.now() - started < 1000);
});

test('stops polling once settled', async () => {
  const { rpc, calls } = fakeRpc([st('confirmed')]);
  await pollConfirmation(rpc, SIG, fast);
  await new Promise((r) => setTimeout(r, 30));
  assert.equal(calls.statuses, 1);
});

test('blockhash strategy: expires once the chain passes lastValidBlockHeight', async () => {
  const { rpc } = fakeRpc([null], [100, 101]);
  const e = await pollConfirmation(rpc, SIG, { ...fast, lastValidBlockHeight: 100 }).catch((e) => e);
  assert.ok(e instanceof TransactionExpiredBlockheightExceededError);
});

test('blockhash strategy: a status found at an expired height still counts', async () => {
  const { rpc } = fakeRpc([st('confirmed')], [101]);
  const res = await pollConfirmation(rpc, SIG, { ...fast, lastValidBlockHeight: 100 });
  assert.equal(res.value.err, null);
});

test('abort signal rejects with its reason', async () => {
  const { rpc } = fakeRpc([null]);
  const e = await pollConfirmation(rpc, SIG, { ...fast, abortSignal: AbortSignal.timeout(20) }).catch((e) => e);
  assert.equal(e.name, 'TimeoutError');
});

test('HttpConfirmConnection never opens a websocket to confirm', async () => {
  const conn = new HttpConfirmConnection('http://127.0.0.1:1', 'confirmed');
  let polled = 0;
  conn.getSignatureStatuses = (async () => (polled++, { context: { slot: 7 }, value: [st('confirmed')] })) as any;
  conn.onSignature = () => {
    throw new Error('websocket subscription used');
  };
  const res = await conn.confirmTransaction(SIG);
  assert.equal(res.value.err, null);
  assert.equal(polled, 1);
});
