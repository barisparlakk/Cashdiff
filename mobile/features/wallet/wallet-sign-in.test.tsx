import { fireEvent, waitFor } from '@testing-library/react-native'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { WalletAccount } from '@/features/wallet/wallet-sign-in'
import { renderWithProviders, TEST_ADDRESS } from '@/test/test-utils'

// The wallet round trip (MWA + the local checks) is replaced by a ready proof; Supabase by a
// recorder. What's under test: the proof goes to Supabase's Web3 sign-in unchanged, the address is
// saved for the user that sign-in returns, and a wallet that's already taken leaves nobody signed in.
const proof = vi.hoisted(() => ({
  result: {
    ok: true,
    proof: { address: '', message: 'www.cashdiff.com wants you to sign in…', signature: new Uint8Array(64).fill(7) },
  } as { ok: boolean; proof?: { address: string; message: string; signature: Uint8Array }; error?: string },
}))
const db = vi.hoisted(() => ({
  web3: { data: { user: { id: 'user-1' } as { id: string } | null }, error: null as { message: string } | null },
  update: { data: [{ id: 'user-1' }] as unknown[] | null, error: null as { code?: string; message: string } | null },
  row: { wallet_address: null as string | null },
  calls: { web3: [] as unknown[], update: [] as { values: unknown; id: string }[] },
}))
const signOut = vi.hoisted(() => vi.fn(async () => {}))
const clipboard = vi.hoisted(() => ({ copyToClipboard: vi.fn(() => true) }))

vi.mock('@/features/wallet/use-wallet-proof', () => ({
  useWalletProof: () => async () => proof.result,
  proofErrorText: () => 'proof failed',
}))
vi.mock('@/features/push/push-feature', () => ({ signOutAndForgetPush: signOut }))
vi.mock('@/features/genesis/seeker-badge', () => ({ SeekerBadge: () => null }))
vi.mock('@/utils/clipboard', () => clipboard)
vi.mock('@/utils/supabase', () => ({
  supabase: {
    auth: {
      signInWithWeb3: async (creds: unknown) => {
        db.calls.web3.push(creds)
        return { ...db.web3, data: { ...db.web3.data, session: { access_token: 'wallet-token' } } }
      },
    },
    from: () => ({
      select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: db.row, error: null }) }) }),
      update: (values: unknown) => ({
        eq: (_col: string, id: string) => ({
          select: async () => {
            db.calls.update.push({ values, id })
            return db.update
          },
        }),
      }),
    }),
  },
}))

describe('WalletAccount', () => {
  beforeEach(() => {
    proof.result.ok = true
    proof.result.proof!.address = TEST_ADDRESS
    db.web3 = { data: { user: { id: 'user-1' } }, error: null }
    db.update = { data: [{ id: 'user-1' }], error: null }
    db.row = { wallet_address: null }
    db.calls.web3 = []
    db.calls.update = []
    signOut.mockClear()
  })

  it('signs in with the wallet and saves it as the payout wallet', async () => {
    const onSignedIn = vi.fn()
    const screen = await renderWithProviders(<WalletAccount onSignedIn={onSignedIn} userId={null} />)
    expect(screen.queryByText(/e-posta ya da şifre gerekmez/i)).toBeTruthy()
    await fireEvent.press(screen.getByText(/^cüzdanla giriş yap$/i))

    await waitFor(() => expect(onSignedIn).toHaveBeenCalledTimes(1))
    expect(db.calls.web3).toEqual([
      { chain: 'solana', message: proof.result.proof!.message, signature: proof.result.proof!.signature },
    ])
    // Saved for the user Supabase just returned, not the (still empty) user id the screen had.
    expect(db.calls.update[0]).toEqual({ values: { wallet_address: TEST_ADDRESS }, id: 'user-1' })
    expect(signOut).not.toHaveBeenCalled()
  })

  it('signs back out when the wallet is already on another account', async () => {
    db.update = { data: null, error: { code: '23505', message: 'duplicate key' } }
    const screen = await renderWithProviders(<WalletAccount userId={null} />)
    await fireEvent.press(screen.getByText(/^cüzdanla giriş yap$/i))

    await waitFor(() => expect(screen.getByText(/başka bir CashDiff hesabına bağlı/)).toBeTruthy())
    expect(signOut).toHaveBeenCalledTimes(1)
  })

  it('treats an update that changed no row as a failed save', async () => {
    db.update = { data: [], error: null }
    const screen = await renderWithProviders(<WalletAccount userId={null} />)
    await fireEvent.press(screen.getByText(/^cüzdanla giriş yap$/i))

    await waitFor(() => expect(screen.getByText(/Cüzdan kaydedilemedi/)).toBeTruthy())
    expect(signOut).toHaveBeenCalledTimes(1)
  })

  it('says so when Supabase refuses the sign-in, and saves nothing', async () => {
    db.web3 = { data: { user: null }, error: { message: 'Web3 provider is disabled' } }
    const screen = await renderWithProviders(<WalletAccount userId={null} />)
    await fireEvent.press(screen.getByText(/^cüzdanla giriş yap$/i))

    await waitFor(() => expect(screen.getByText('Giriş tamamlanmadı. Tekrar dene.')).toBeTruthy())
    expect(db.calls.update).toHaveLength(0)
  })

  it('shows the two Phantom tips before the user taps sign in, and keeps them off a signed-in card', async () => {
    const screen = await renderWithProviders(<WalletAccount userId={null} />)
    expect(screen.getByText('İmza ücretsiz. Cüzdanında para olması gerekmez.')).toBeTruthy()
    expect(screen.getByText('Phantom kullanıyorsan Ayarlar → Geliştirici Ayarları → Testnet modunu aç.')).toBeTruthy()
    expect(screen.queryByText(/Phantom’u indir/)).toBeNull()

    db.row = { wallet_address: TEST_ADDRESS }
    const signedIn = await renderWithProviders(<WalletAccount userId="user-1" />)
    expect(signedIn.queryByText(/Testnet modunu aç/)).toBeNull()
  })

  it('stops before Supabase when the wallet doesn’t sign', async () => {
    proof.result.ok = false
    proof.result.error = 'declined'
    const screen = await renderWithProviders(<WalletAccount userId={null} />)
    await fireEvent.press(screen.getByText(/^cüzdanla giriş yap$/i))

    await waitFor(() => expect(screen.getByText('proof failed')).toBeTruthy())
    expect(db.calls.web3).toHaveLength(0)
    expect(screen.queryByText(/Phantom’u indir/)).toBeNull()
  })

  it('offers a wallet download when the phone has no wallet app', async () => {
    proof.result.ok = false
    proof.result.error = 'no_wallet'
    const screen = await renderWithProviders(<WalletAccount userId={null} />)
    await fireEvent.press(screen.getByText(/^cüzdanla giriş yap$/i))

    await waitFor(() => expect(screen.getByText(/Phantom’u indir/)).toBeTruthy())
    expect(db.calls.web3).toHaveLength(0)
  })

  it('shows the saved wallet and lets the user copy its full address when signed in', async () => {
    clipboard.copyToClipboard.mockClear()
    db.row = { wallet_address: TEST_ADDRESS }
    const screen = await renderWithProviders(<WalletAccount userId="user-1" />)
    await waitFor(() => expect(screen.getByText('Gsbw…ZoP1')).toBeTruthy())
    await fireEvent.press(screen.getByRole('button', { name: 'Adresi kopyala' }))
    expect(clipboard.copyToClipboard).toHaveBeenCalledWith(TEST_ADDRESS)
    expect(screen.getByText('Adres kopyalandı')).toBeTruthy()
    expect(screen.getByText(/^çıkış yap$/i)).toBeTruthy()
  })
})
