import { renderHook } from '@testing-library/react-native'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { proofErrorText, useWalletProof } from '@/features/wallet/use-wallet-proof'

// The real hook, with only the wallet itself replaced: what a failed `signIn` is turned into is
// under test here, not the mocked component.
const wallet = vi.hoisted(() => ({
  signIn: vi.fn(async (_payload: unknown): Promise<unknown> => {
    throw new Error('not set')
  }),
  disconnect: vi.fn(async () => {}),
}))

vi.mock('@/components/seeker-wallet-provider', () => ({
  useSeekerWallet: () => ({
    account: null,
    chain: 'solana:devnet',
    disconnect: wallet.disconnect,
    identity: { name: 'mobile', uri: 'https://www.cashdiff.com' },
    signIn: wallet.signIn,
  }),
}))

async function failWith(error: unknown) {
  wallet.signIn.mockRejectedValueOnce(error)
  const { result } = await renderHook(() => useWalletProof())
  return result.current()
}

describe('useWalletProof failures', () => {
  beforeEach(() => {
    wallet.signIn.mockReset()
  })

  it('keeps a generic transport failure generic: "Invalid network response"', async () => {
    const result = await failWith(new Error('Invalid network response'))
    expect(result).toEqual({ ok: false, error: 'declined' })
    expect(proofErrorText('declined')).toBe('Giriş tamamlanmadı. Tekrar dene.')
  })

  it('does not send "Network not found" to the install-a-wallet flow', async () => {
    expect(await failWith(new Error('Network not found'))).toEqual({ ok: false, error: 'declined' })
  })

  it('names a wrong network only when the wallet rejects the chain or cluster', async () => {
    expect(await failWith(new Error('Cluster mismatch: the wallet is on mainnet-beta'))).toEqual({
      ok: false,
      error: 'wrong_network',
    })
  })

  it('sends a missing wallet app to the install flow, by message or by adapter code', async () => {
    expect(await failWith(new Error('android.content.ActivityNotFoundException: No Activity found'))).toEqual({
      ok: false,
      error: 'no_wallet',
    })
    expect(await failWith(Object.assign(new Error('association failed'), { code: 'no-wallet-found' }))).toEqual({
      ok: false,
      error: 'no_wallet',
    })
  })
})
