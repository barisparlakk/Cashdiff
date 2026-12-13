// One Sign In With Solana round trip through Mobile Wallet Adapter (docs/INTERFACES.md §15).
// The wallet connects and signs in the same launch. Before anyone uses the answer, the app checks:
// the address is the key that signed, the signed text carries this sign-in's nonce, and the
// Ed25519 signature is valid. Used by wallet sign-in (the account) and by linking a payout wallet
// to an older email account.
import {
  Address,
  getBase58Decoder,
  getPublicKeyFromAddress,
  getUtf8Decoder,
  SignatureBytes,
  verifySignature,
} from '@solana/kit'
import { useCallback } from 'react'
import { useSeekerWallet } from '@/components/seeker-wallet-provider'
import { t } from '@/constants/copy'
import { checkSignInResult, isNoWalletError, isWrongNetworkError, newNonce, signInPayload } from './wallet-logic'

/** What the wallet signed: the exact text and its signature, as Supabase's Web3 sign-in wants them. */
export type WalletProof = { address: string; message: string; signature: Uint8Array }
export type ProofError = 'no_wallet' | 'wrong_network' | 'declined' | 'bad_signature'
export type ProofResult = { ok: true; proof: WalletProof } | { ok: false; error: ProofError }

export function useWalletProof() {
  const { account, chain, disconnect, identity, signIn } = useSeekerWallet()

  return useCallback(async (): Promise<ProofResult> => {
    const nonce = newNonce(crypto.getRandomValues(new Uint8Array(16)))
    let result
    try {
      // A stored session can outlive the wallet's side of it (the wallet app was reinstalled or
      // reset), and then the wallet refuses every request without even opening. Signing in drops
      // it first, so the wallet always asks afresh, and the user can pick another wallet.
      if (account) await disconnect().catch(() => {})
      result = await signIn(
        signInPayload({
          uri: identity.uri!,
          chainId: chain,
          statement: t.settings.walletStatement,
          nonce,
          now: new Date(),
        }),
      )
    } catch (e) {
      const text = e instanceof Error ? e.message : String(e)
      return {
        ok: false,
        error: isNoWalletError(text) ? 'no_wallet' : isWrongNetworkError(text) ? 'wrong_network' : 'declined',
      }
    }

    const message = getUtf8Decoder().decode(result.signedMessage)
    const check = checkSignInResult(
      { address: result.address, publicKeyBase58: getBase58Decoder().decode(result.publicKey), signedMessage: message },
      nonce,
    )
    if (!check.ok || !(await signatureIsValid(result.address, result.signature, result.signedMessage))) {
      return { ok: false, error: 'bad_signature' }
    }
    return { ok: true, proof: { address: check.address, message, signature: result.signature } }
  }, [account, chain, disconnect, identity, signIn])
}

/** Ed25519 check of the Sign In With Solana signature, with WebCrypto (react-native-quick-crypto). */
async function signatureIsValid(address: string, signature: Uint8Array, message: Uint8Array): Promise<boolean> {
  try {
    const key = await getPublicKeyFromAddress(address as Address)
    return await verifySignature(key, signature as SignatureBytes, message)
  } catch {
    return false
  }
}

/** A failed proof, in the words the user sees. */
export function proofErrorText(error: ProofError): string {
  if (error === 'no_wallet') return t.settings.walletNoApp
  if (error === 'bad_signature') return t.settings.walletBadSignature
  if (error === 'wrong_network') return t.settings.walletWrongNetwork
  return t.settings.walletSignFailed
}
