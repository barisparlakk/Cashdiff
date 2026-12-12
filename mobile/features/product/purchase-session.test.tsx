import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, waitFor } from '@testing-library/react-native'
import { Text } from 'react-native'
import { expect, it, vi } from 'vitest'
import { usePurchase } from './use-product'

const account = vi.hoisted(() => ({ id: 'first' as string | null }))
vi.mock('@/utils/supabase', () => ({
  supabase: {},
  useSession: () => (account.id ? { user: { id: account.id } } : null),
}))
vi.mock('./product-api', () => ({
  readPurchase: vi.fn(async () => (account.id === 'first' ? { title: 'Private item' } : null)),
}))

function Detail() {
  const purchase = usePurchase('policy')
  return <Text>{purchase.data?.title ?? 'No purchase'}</Text>
}

it('isolates cached purchase details across sign-out and account changes', async () => {
  const client = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity, gcTime: Infinity } } })
  const detail = () => (
    <QueryClientProvider client={client}>
      <Detail />
    </QueryClientProvider>
  )
  const screen = await render(detail())
  await waitFor(() => expect(screen.getByText('Private item')).toBeTruthy())
  account.id = null
  await screen.rerender(detail())
  expect(screen.queryByText('Private item')).toBeNull()
  account.id = 'second'
  await screen.rerender(detail())
  expect(screen.queryByText('Private item')).toBeNull()
  await screen.unmount()
  client.clear()
})
