import { useQuery } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { readRequest, RequestRow } from '@/features/track/track-api'
import { SUPABASE_ANON_KEY, SUPABASE_URL } from '@/utils/supabase'

export const POLL_MS = 3_000
/** Stop polling after this long, so a request the agent never picks up doesn't spin forever. */
export const POLL_LIMIT_MS = 2 * 60_000

/**
 * The policy request's row, re-read every 3 s while the agent is still deciding (§5), for at most
 * 2 minutes. After that `timedOut` is true until `checkAgain()` starts another 2 minutes.
 */
export function useTrackRequest(userId: string, requestId: string | null, accessToken: string | undefined) {
  const [round, setRound] = useState(0)
  const [timedOutRound, setTimedOutRound] = useState<string | null>(null)
  const roundKey = requestId ? `${requestId}#${round}` : null
  const timedOut = roundKey != null && timedOutRound === roundKey

  useEffect(() => {
    if (!roundKey) return
    const timer = setTimeout(() => setTimedOutRound(roundKey), POLL_LIMIT_MS)
    return () => clearTimeout(timer)
  }, [roundKey])

  const query = useQuery<RequestRow | null>({
    enabled: !!requestId && !!accessToken,
    queryKey: ['policy-request', userId, requestId],
    // TanStack's signal is aborted when the screen goes away mid-read; the read is then cancelled
    // quietly (no error state) instead of finishing in the background.
    queryFn: ({ signal }) =>
      readRequest(
        { supabaseUrl: SUPABASE_URL, anonKey: SUPABASE_ANON_KEY, accessToken: accessToken!, signal },
        requestId!,
      ),
    refetchInterval: (q) => {
      const row = q.state.data
      return !timedOut && (!row || row.status === 'pending') ? POLL_MS : false
    },
  })

  return {
    data: query.data,
    isError: query.isError,
    timedOut,
    /** Reads the status right now, or joins the read already running. Polling carries on as before. */
    refresh: () => {
      void query.refetch({ cancelRefetch: false })
    },
    checkAgain: () => {
      setRound((r) => r + 1)
      void query.refetch({ cancelRefetch: false })
    },
  }
}
