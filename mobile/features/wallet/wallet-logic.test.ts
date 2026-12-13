import { describe, expect, it } from 'vitest'
import {
  checkSignInResult,
  classifyWalletError,
  isNoWalletError,
  isWrongNetworkError,
  newNonce,
  saveErrorKind,
  shortAddress,
  signInPayload,
  walletView,
} from './wallet-logic'

const A = '8kJUTkWQoZUU6ygfBDoKVR9dvxeCaZs5g2wrjnNZR73j'
const B = '7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU'

describe('newNonce', () => {
  it('is lowercase hex, two characters per byte', () => {
    expect(newNonce(new Uint8Array([0, 15, 16, 255]))).toBe('000f10ff')
  })
})

describe('signInPayload', () => {
  it('takes the domain from the dApp URI and stamps the time', () => {
    const p = signInPayload({
      uri: 'https://www.cashdiff.com',
      chainId: 'solana:devnet',
      statement: 'Refunds go to this wallet.',
      nonce: 'abc123',
      now: new Date('2026-12-07T10:00:00.000Z'),
    })
    expect(p).toEqual({
      domain: 'www.cashdiff.com',
      uri: 'https://www.cashdiff.com',
      statement: 'Refunds go to this wallet.',
      version: '1',
      chainId: 'solana:devnet',
      nonce: 'abc123',
      issuedAt: '2026-12-07T10:00:00.000Z',
    })
  })
})

describe('checkSignInResult', () => {
  const message = `www.cashdiff.com wants you to sign in with your Solana account:\n${A}\n\nRefunds go to this wallet.\n\nNonce: n0nce`
  it('accepts an answer whose key, address and nonce agree', () => {
    expect(checkSignInResult({ address: A, publicKeyBase58: A, signedMessage: message }, 'n0nce')).toEqual({
      ok: true,
      address: A,
    })
  })
  it('rejects an address that is not the signing key', () => {
    expect(checkSignInResult({ address: A, publicKeyBase58: B, signedMessage: message }, 'n0nce')).toEqual({
      ok: false,
      reason: 'address_mismatch',
    })
  })
  it('rejects a message that names another address', () => {
    expect(checkSignInResult({ address: B, publicKeyBase58: B, signedMessage: message }, 'n0nce')).toEqual({
      ok: false,
      reason: 'address_mismatch',
    })
  })
  it('rejects an old message without this nonce', () => {
    expect(checkSignInResult({ address: A, publicKeyBase58: A, signedMessage: message }, 'other')).toEqual({
      ok: false,
      reason: 'nonce_missing',
    })
  })
})

describe('walletView', () => {
  it('waits while the saved wallet is loading', () => {
    expect(walletView(undefined, A)).toEqual({ kind: 'loading' })
  })
  it('asks for a wallet when none is saved', () => {
    expect(walletView(null, null)).toEqual({ kind: 'none' })
    expect(walletView(null, A)).toEqual({ kind: 'none' })
  })
  it('shows the saved wallet, connected or not', () => {
    expect(walletView(A, null)).toEqual({ kind: 'saved', address: A })
    expect(walletView(A, A)).toEqual({ kind: 'saved', address: A })
  })
  it('offers a switch when another wallet is connected', () => {
    expect(walletView(A, B)).toEqual({ kind: 'different', saved: A, connected: B })
  })
})

describe('saveErrorKind', () => {
  it('maps a unique violation to "taken" and anything else to "failed"', () => {
    expect(saveErrorKind(null)).toBeNull()
    expect(saveErrorKind({ code: '23505' })).toBe('taken')
    expect(saveErrorKind({ code: '42501' })).toBe('failed')
    expect(saveErrorKind({})).toBe('failed')
  })
})

describe('shortAddress', () => {
  it('keeps the first and last four characters', () => {
    expect(shortAddress(B)).toBe('7xKX…gAsU')
    expect(shortAddress('short')).toBe('short')
  })
})

describe('isWrongNetworkError', () => {
  it('only fires when the wallet itself names the network', () => {
    expect(isWrongNetworkError('Wrong network: switch to devnet')).toBe(true)
    expect(isWrongNetworkError('Cluster not supported by this wallet')).toBe(true)
    expect(isWrongNetworkError('Chain mismatch')).toBe(true)
    expect(isWrongNetworkError('Unsupported chain: solana:devnet')).toBe(true)
    expect(isWrongNetworkError('Cluster mismatch: the wallet is on mainnet-beta')).toBe(true)
  })
  it('leaves a decline, a timeout and a connection error generic', () => {
    expect(isWrongNetworkError('User rejected the request')).toBe(false)
    expect(isWrongNetworkError('authorization request declined')).toBe(false)
    expect(isWrongNetworkError('Network request failed')).toBe(false)
    expect(isWrongNetworkError('Invalid network response')).toBe(false)
    expect(isWrongNetworkError('Network not found')).toBe(false)
    // Our own chain id or RPC host inside an unrelated failure is not a wrong-network signal.
    expect(isWrongNetworkError('authorization failed for solana:devnet')).toBe(false)
    expect(isWrongNetworkError('fetch failed: https://api.devnet.solana.com/')).toBe(false)
    expect(isWrongNetworkError('')).toBe(false)
  })
})

describe('isNoWalletError', () => {
  it('spots the phone having no wallet app, whichever layer says it', () => {
    expect(isNoWalletError('No Mobile Wallet Adapter wallet is installed')).toBe(true)
    expect(isNoWalletError('Found no installed wallet that supports the mobile wallet protocol.')).toBe(true)
    expect(isNoWalletError('android.content.ActivityNotFoundException: No Activity found')).toBe(true)
  })
  it('leaves a declined or failed signature alone', () => {
    expect(isNoWalletError('User rejected the request')).toBe(false)
    expect(isNoWalletError('authorization request declined')).toBe(false)
    // A bare "not found" is not enough: these are network and server failures.
    expect(isNoWalletError('Network not found')).toBe(false)
    expect(isNoWalletError('Invalid network response')).toBe(false)
    expect(isNoWalletError('Account not found')).toBe(false)
  })
  it('knows the other wallet-specific phrases', () => {
    expect(isNoWalletError('No wallet')).toBe(true)
    expect(isNoWalletError('Wallet not found')).toBe(true)
    expect(isNoWalletError('No installed wallet')).toBe(true)
    expect(isNoWalletError('no mobile wallet available')).toBe(true)
  })
})

describe('classifyWalletError', () => {
  it('trusts the adapter error code for a missing wallet', () => {
    expect(classifyWalletError(Object.assign(new Error('boom'), { code: 'no-wallet-found' }))).toBe('no_wallet')
    expect(classifyWalletError(Object.assign(new Error('boom'), { code: 'ERROR_WALLET_NOT_FOUND' }))).toBe('no_wallet')
    expect(classifyWalletError(Object.assign(new Error('boom'), { code: 'request-declined' }))).toBe('declined')
  })
  it('falls back to the wallet’s own text, and to a plain failure', () => {
    expect(classifyWalletError(new Error('Cluster mismatch'))).toBe('wrong_network')
    expect(classifyWalletError('ActivityNotFoundException')).toBe('no_wallet')
    expect(classifyWalletError(new Error('Invalid network response'))).toBe('declined')
  })
})
