// The pure rules behind Settings → sign-in and payout wallet (docs/INTERFACES.md §7, §15).
// No React and no network here, so every rule is covered by wallet-logic.test.ts.

import type { SeekerSignInPayload } from '@solana-mobile/seeker-connect-react-native'

/** A loose email check: enough to catch typos before Supabase sends a code. */
export function isEmail(text: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(text.trim())
}

/**
 * The one-time code as Supabase wants it: digits only. Its length is a Supabase setting (now 8);
 * like the extension, accept 6–10 (§7). Spaces and dashes a mail app adds are dropped.
 * Null when it can't be a code.
 */
export function normalizeCode(text: string): string | null {
  const digits = text.replace(/[\s-]/g, '')
  return /^\d{6,10}$/.test(digits) ? digits : null
}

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

/** Supabase's answer to the code, in the words the user sees. */
export function verifyErrorKind(error: { code?: string; status?: number } | null): 'wrong_code' | 'failed' | null {
  if (!error) return null
  if (error.code === 'otp_expired' || error.status === 403 || error.status === 400) return 'wrong_code'
  return 'failed'
}

/** "7xKX…gAsU": enough of an address to recognise it. */
export function shortAddress(address: string): string {
  return address.length > 10 ? `${address.slice(0, 4)}…${address.slice(-4)}` : address
}
