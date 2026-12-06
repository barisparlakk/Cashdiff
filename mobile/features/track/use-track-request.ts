import { useQuery } from '@tanstack/react-query'
import { readRequest, RequestRow } from '@/features/track/track-api'
import { SUPABASE_ANON_KEY, SUPABASE_URL } from '@/utils/supabase'

export const POLL_MS = 3_000

/** The policy request's row, re-read every 3 s while the agent is still deciding (§5). */
export function useTrackRequest(requestId: string | null, accessToken: string | undefined) {
  return useQuery<RequestRow | null>({
    enabled: !!requestId && !!accessToken,
    queryKey: ['policy-request', requestId],
    queryFn: () =>
      readRequest({ supabaseUrl: SUPABASE_URL, anonKey: SUPABASE_ANON_KEY, accessToken: accessToken! }, requestId!),
    refetchInterval: (query) => {
      const row = query.state.data
      return !row || row.status === 'pending' ? POLL_MS : false
    },
  })
}
