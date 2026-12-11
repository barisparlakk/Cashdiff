import { describe, expect, it, vi } from 'vitest'
import type { SupabaseClient } from '@supabase/supabase-js'
import { saveToken, signOutAndForget, TOKEN_KEY, type KeyValue } from '@/features/push/push-api'
import { easProjectId, isRefundPush, refundPushPolicyId } from '@/features/push/push-logic'

const TOKEN = 'ExponentPushToken[abc]'

describe('easProjectId', () => {
  it('reads the EAS project id from the app config, else from the EAS build', () => {
    expect(easProjectId({ expoConfig: { extra: { eas: { projectId: 'p1' } } } })).toBe('p1')
    expect(easProjectId({ expoConfig: { extra: {} }, easConfig: { projectId: 'p2' } })).toBe('p2')
  })
  it('is null before `eas init`', () => {
    expect(easProjectId({ expoConfig: null, easConfig: null })).toBeNull()
    expect(easProjectId({ expoConfig: { extra: { eas: { projectId: '' } } } })).toBeNull()
  })
})

describe('isRefundPush', () => {
  it('matches only the agent’s refund push', () => {
    expect(isRefundPush({ type: 'refund', policy_id: 'p' })).toBe(true)
    expect(isRefundPush({ type: 'other' })).toBe(false)
    expect(isRefundPush(null)).toBe(false)
    expect(isRefundPush('refund')).toBe(false)
  })
})

describe('refundPushPolicyId', () => {
  it('extracts the policy_id from a refund push and returns null otherwise', () => {
    expect(refundPushPolicyId({ type: 'refund', policy_id: 'pol-123' })).toBe('pol-123')
    expect(refundPushPolicyId({ type: 'refund', policy_id: '' })).toBeNull()
    expect(refundPushPolicyId({ type: 'other', policy_id: 'pol-123' })).toBeNull()
    expect(refundPushPolicyId(null)).toBeNull()
  })
})

function memory(initial: Record<string, string> = {}): KeyValue & { data: Record<string, string> } {
  const data = { ...initial }
  return {
    data,
    getItem: async (k) => data[k] ?? null,
    setItem: async (k, v) => {
      data[k] = v
    },
    removeItem: async (k) => {
      delete data[k]
    },
  }
}

function fakeDb(opts: { rpcError?: string; deleteError?: string } = {}) {
  const calls: string[] = []
  const db = {
    rpc: vi.fn(async (fn: string, args: { token: string }) => {
      calls.push(`rpc ${fn} ${args.token}`)
      return { error: opts.rpcError ? { message: opts.rpcError } : null }
    }),
    from: (table: string) => ({
      delete: () => ({
        eq: async (col: string, value: string) => {
          calls.push(`delete ${table} ${col}=${value}`)
          return { error: opts.deleteError ? { message: opts.deleteError } : null }
        },
      }),
    }),
    auth: {
      signOut: vi.fn(async (o: { scope: string }) => {
        calls.push(`signOut ${o.scope}`)
        return { error: null }
      }),
    },
  } as unknown as SupabaseClient
  return { db, calls }
}

describe('saveToken', () => {
  it('registers through the function and remembers the token on the phone', async () => {
    const { db, calls } = fakeDb()
    const storage = memory()
    expect(await saveToken(db, storage, TOKEN)).toBe(true)
    expect(calls).toEqual([`rpc register_push_token ${TOKEN}`])
    expect(storage.data[TOKEN_KEY]).toBe(TOKEN)
  })
  it('remembers nothing when the server refused', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    const { db } = fakeDb({ rpcError: 'not signed in' })
    const storage = memory()
    expect(await saveToken(db, storage, TOKEN)).toBe(false)
    expect(storage.data[TOKEN_KEY]).toBeUndefined()
  })
})

describe('signOutAndForget', () => {
  it('deletes the token before the session ends', async () => {
    const { db, calls } = fakeDb()
    const storage = memory({ [TOKEN_KEY]: TOKEN })
    await signOutAndForget(db, storage)
    expect(calls).toEqual([`delete push_tokens expo_token=${TOKEN}`, 'signOut local'])
    expect(storage.data[TOKEN_KEY]).toBeUndefined()
  })
  it('still signs out when there is no token or the delete fails', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    const a = fakeDb()
    await signOutAndForget(a.db, memory())
    expect(a.calls).toEqual(['signOut local'])
    const b = fakeDb({ deleteError: 'offline' })
    await signOutAndForget(b.db, memory({ [TOKEN_KEY]: TOKEN }))
    expect(b.calls.at(-1)).toBe('signOut local')
  })
})
