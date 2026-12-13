import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react-native'
import { type ReactNode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useTrackRequest } from '@/features/track/use-track-request'

vi.mock('@/utils/supabase', () => ({ SUPABASE_URL: 'https://p.supabase.co', SUPABASE_ANON_KEY: 'anon' }))

const pending = [{ id: 'req-1', status: 'pending', reason: null, observed_price: null, policies: null }]
const accepted = [{ id: 'req-1', status: 'accepted', reason: null, observed_price: 1_000, policies: null }]

type Pending = { signal: AbortSignal | undefined; resolve: (rows: unknown) => void }

/** A fetch that stays open until the test answers it, and rejects like the platform when aborted. */
function slowFetch() {
  const calls: Pending[] = []
  const fetchMock = vi.fn((_url: string, init?: RequestInit) => {
    return new Promise<Response>((resolve, reject) => {
      const signal = init?.signal ?? undefined
      signal?.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')))
      calls.push({ signal, resolve: (rows) => resolve(new Response(JSON.stringify(rows), { status: 200 })) })
    })
  })
  return { calls, fetchMock }
}

function wrapperFor(client: QueryClient) {
  return function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={client}>{children}</QueryClientProvider>
  }
}

describe('useTrackRequest', () => {
  let client: QueryClient
  beforeEach(() => {
    client = new QueryClient({ defaultOptions: { queries: { gcTime: 0, retry: false, staleTime: 0 } } })
  })
  afterEach(() => {
    vi.unstubAllGlobals()
    client.clear()
  })

  it('joins the read in flight when refresh or check-again is tapped repeatedly', async () => {
    const { calls, fetchMock } = slowFetch()
    vi.stubGlobal('fetch', fetchMock)
    const { result } = await renderHook(() => useTrackRequest('user-1', 'req-1', 'token'), {
      wrapper: wrapperFor(client),
    })
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1))
    // The first read comes back "pending", so later reads replace data that is already on screen.
    await act(async () => calls[0].resolve(pending))
    await waitFor(() => expect(result.current.data?.status).toBe('pending'))

    // A slow read starts (the user taps "Durumu yenile"), then they keep tapping.
    await act(async () => {
      result.current.refresh()
    })
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2))
    await act(async () => {
      result.current.refresh()
      result.current.refresh()
      result.current.checkAgain()
      result.current.refresh()
    })

    // No further fetch, and the slow one was neither replaced nor aborted by the taps.
    expect(fetchMock).toHaveBeenCalledTimes(2)
    expect(calls[1].signal?.aborted).toBe(false)

    await act(async () => calls[1].resolve(accepted))
    await waitFor(() => expect(result.current.data?.status).toBe('accepted'))
    expect(result.current.isError).toBe(false)
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('aborts the read when the screen unmounts mid-poll, without an error', async () => {
    const { calls, fetchMock } = slowFetch()
    vi.stubGlobal('fetch', fetchMock)
    const { result, unmount } = await renderHook(() => useTrackRequest('user-1', 'req-1', 'token'), {
      wrapper: wrapperFor(client),
    })
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1))
    expect(calls[0].signal?.aborted).toBe(false)

    await unmount()

    await waitFor(() => expect(calls[0].signal?.aborted).toBe(true))
    expect(result.current.isError).toBe(false)
    expect(client.getQueryState(['policy-request', 'user-1', 'req-1'])?.status).not.toBe('error')
  })
})
