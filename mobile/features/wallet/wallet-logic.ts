// The pure rules behind Settings → wallet sign-in and the payout wallet (docs/INTERFACES.md §15).
// No React and no network here, so every rule is covered by wallet-logic.test.ts.

import type { SeekerSignInPayload } from '@solana-mobile/seeker-connect-react-native'

/** Random hex for the Sign In With Solana nonce, so an old signed message can't be replayed. */
export function newNonce(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
}

/** The Sign In With Solana request the wallet shows and signs. */
export function signInPayload(opts: {
  uri: string
  chainId: string
  statement: string
  nonce: string
  now: Date
}): SeekerSignInPayload {
  return {
    domain: new URL(opts.uri).host,
    uri: opts.uri,
    statement: opts.statement,
    version: '1',
    chainId: opts.chainId,
    nonce: opts.nonce,
    issuedAt: opts.now.toISOString(),
  }
}

export type SignInCheck = { ok: true; address: string } | { ok: false; reason: 'address_mismatch' | 'nonce_missing' }

/**
 * Checks the wallet's answer before we save its address:
 * - the address it reports is the public key it signed with
 * - the signed text names that address and carries our nonce, so it's this sign-in and not an old one
 * The signature itself is checked separately (verifySignInSignature), because that needs WebCrypto.
 */
export function checkSignInResult(
  result: { address: string; publicKeyBase58: string; signedMessage: string },
  nonce: string,
): SignInCheck {
  if (result.address !== result.publicKeyBase58 || !result.signedMessage.includes(result.address)) {
    return { ok: false, reason: 'address_mismatch' }
  }
  if (!result.signedMessage.includes(nonce)) return { ok: false, reason: 'nonce_missing' }
  return { ok: true, address: result.address }
}

/** What the wallet section shows, from the saved payout wallet and the one connected right now. */
export type WalletView =
  | { kind: 'loading' }
  | { kind: 'none' } // nothing saved, nothing connected: ask to sign in with a wallet
  | { kind: 'saved'; address: string } // the saved wallet (connected or not)
  | { kind: 'different'; saved: string; connected: string } // connected ≠ saved: offer to switch

export function walletView(saved: string | null | undefined, connected: string | null): WalletView {
  if (saved === undefined) return { kind: 'loading' }
  if (saved && connected && connected !== saved) return { kind: 'different', saved, connected }
  if (saved) return { kind: 'saved', address: saved }
  return { kind: 'none' }
}

export type SaveError = 'taken' | 'failed'

/**
 * Supabase's answer to saving users.wallet_address, in the words the user sees.
 * 23505 is Postgres' unique violation: the wallet is already on another CashDiff account (§6).
 */
export function saveErrorKind(error: { code?: string } | null): SaveError | null {
  if (!error) return null
  return error.code === '23505' ? 'taken' : 'failed'
}

/** "7xKX…gAsU": enough of an address to recognise it. */
export function shortAddress(address: string): string {
  return address.length > 10 ? `${address.slice(0, 4)}…${address.slice(-4)}` : address
}

/**
 * True when signing failed because the phone has no wallet app for Mobile Wallet Adapter.
 * The Seeker SDK says "No Mobile Wallet Adapter wallet is installed"; the MWA protocol says
 * "Found no installed wallet…" (ERROR_WALLET_NOT_FOUND); Android says ActivityNotFoundException.
 */
export function isNoWalletError(text: string): boolean {
  return /not ?found|no wallet|no installed wallet|wallet is installed|no mobile wallet|ActivityNotFound/i.test(text)
}

/**
 * True when the wallet itself says the network is wrong (mainnet vs devnet/testnet), so the app only
 * suggests Phantom's Testnet mode when that's really the problem. Any other failure stays generic.
 */
export function isWrongNetworkError(text: string): boolean {
  // Only qualified phrases: a bare "devnet" or "cluster" also shows up in chain ids (solana:devnet) and
  // RPC URLs inside unrelated failures, and we always ask for devnet.
  return /(wrong|unsupported|invalid|unknown|mismatched?)\s+(network|chain|cluster)|(network|chain|cluster)\s+(mismatch|not supported|unsupported)/i.test(
    text,
  )
}

/** Play Store page of a wallet that speaks Mobile Wallet Adapter, for phones that have none. */
export const WALLET_STORE_URL = 'https://play.google.com/store/apps/details?id=app.phantom'
