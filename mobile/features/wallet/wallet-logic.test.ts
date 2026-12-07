import { describe, expect, it } from 'vitest'
import {
  checkSignInResult,
  isEmail,
  newNonce,
  normalizeCode,
  saveErrorKind,
  shortAddress,
  signInPayload,
  verifyErrorKind,
  walletView,
} from './wallet-logic'

const A = '8kJUTkWQoZUU6ygfBDoKVR9dvxeCaZs5g2wrjnNZR73j'
const B = '7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU'

describe('isEmail', () => {
  it('takes ordinary addresses, trimmed', () => {
    expect(isEmail('selim@example.com')).toBe(true)
    expect(isEmail('  ad.soyad+cd@mail.com.tr ')).toBe(true)
  })
  it('rejects typos', () => {
    for (const bad of ['', 'selim', 'selim@', '@example.com', 'selim@example', 'se lim@example.com', 'a@b.c']) {
      expect(isEmail(bad)).toBe(false)
    }
  })
})

describe('normalizeCode', () => {
  it('keeps 6–10 digits, dropping spaces and dashes', () => {
    expect(normalizeCode('12345678')).toBe('12345678')
    expect(normalizeCode(' 1234 5678 ')).toBe('12345678')
    expect(normalizeCode('123-456')).toBe('123456')
    expect(normalizeCode('1234567890')).toBe('1234567890')
  })
  it('rejects anything that cannot be a code', () => {
    for (const bad of ['', '12345', '12345678901', '1234abcd', '١٢٣٤٥٦']) expect(normalizeCode(bad)).toBeNull()
  })
})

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

describe('verifyErrorKind', () => {
  it('treats expired or rejected codes as a wrong code', () => {
    expect(verifyErrorKind(null)).toBeNull()
    expect(verifyErrorKind({ code: 'otp_expired' })).toBe('wrong_code')
    expect(verifyErrorKind({ status: 403 })).toBe('wrong_code')
    expect(verifyErrorKind({ status: 500 })).toBe('failed')
  })
})

describe('shortAddress', () => {
  it('keeps the first and last four characters', () => {
    expect(shortAddress(B)).toBe('7xKX…gAsU')
    expect(shortAddress('short')).toBe('short')
  })
})
