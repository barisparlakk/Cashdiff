import { describe, expect, it } from 'vitest'
import {
  classifyLink,
  firstLink,
  formatKurus,
  parseLiraToKurus,
  priceInput,
  productStoreForUrl,
  summarizeProductUrl,
} from '@/features/track/track-url'

describe('firstLink', () => {
  it('finds the link inside a store app’s share text and drops sentence punctuation', () => {
    expect(firstLink('Bu ürüne bak! https://www.vatanbilgisayar.com/apple-airpods.html.')).toBe(
      'https://www.vatanbilgisayar.com/apple-airpods.html',
    )
    expect(firstLink('https://cashdiff-demo-store.vercel.app/p/kulaklik?ref=share')).toBe(
      'https://cashdiff-demo-store.vercel.app/p/kulaklik?ref=share',
    )
    expect(firstLink('(https://www.mediamarkt.com.tr/tr/product/_x-123.html)')).toBe(
      'https://www.mediamarkt.com.tr/tr/product/_x-123.html',
    )
  })

  it('returns null when there is no web link', () => {
    for (const text of [null, undefined, '', 'just text', 'ftp://example.com/file', 'https://']) {
      expect(firstLink(text)).toBeNull()
    }
  })
})

describe('classifyLink', () => {
  it('knows the policy stores, like create-policy does', () => {
    expect(classifyLink('https://cashdiff-demo-store.vercel.app/p/1')).toMatchObject({
      kind: 'supported',
      store: 'demo',
    })
    expect(classifyLink('https://demo.cashdiff.com/p/1')).toMatchObject({ kind: 'supported', store: 'demo' })
    expect(classifyLink('https://www.vatanbilgisayar.com/x.html')).toMatchObject({ kind: 'supported', store: 'vatan' })
    expect(classifyLink('https://www.mediamarkt.com.tr/tr/product/x')).toMatchObject({
      kind: 'supported',
      store: 'mediamarkt',
    })
  })

  it('names the stores we can’t protect yet, and refuses look-alike hosts', () => {
    expect(classifyLink('Bak: https://ty.gl/abc')).toMatchObject({ kind: 'unsupported', storeName: 'Trendyol' })
    expect(classifyLink('https://www.trendyol.com/apple/x-p-1')).toMatchObject({
      kind: 'unsupported',
      storeName: 'Trendyol',
    })
    expect(classifyLink('https://www.hepsiburada.com/x-p-HB1')).toMatchObject({
      kind: 'unsupported',
      storeName: 'Hepsiburada',
    })
    expect(classifyLink('https://www.amazon.com.tr/dp/B0')).toMatchObject({ kind: 'unsupported', storeName: 'Amazon' })
    expect(classifyLink('https://vatanbilgisayar.com.evil.example/x')).toMatchObject({ kind: 'not_a_store' })
    expect(classifyLink('nothing here')).toEqual({ kind: 'no_link' })
  })
})

describe('parseLiraToKurus', () => {
  it('reads Turkish and plain price formats', () => {
    expect(parseLiraToKurus('12.999,90')).toBe(1_299_990)
    expect(parseLiraToKurus('12999,9')).toBe(1_299_990)
    expect(parseLiraToKurus('₺12.999')).toBe(1_299_900)
    expect(parseLiraToKurus('12.999 TL')).toBe(1_299_900)
    expect(parseLiraToKurus('1.234.567,00')).toBe(123_456_700)
    expect(parseLiraToKurus('12999.90')).toBe(1_299_990)
    expect(parseLiraToKurus('12 999')).toBe(1_299_900)
    expect(parseLiraToKurus('94')).toBe(9_400)
    expect(parseLiraToKurus('0,50')).toBe(50)
  })

  it('refuses what isn’t a price', () => {
    for (const s of ['', 'abc', '0', '0,00', '12,99,1', '12.9999', '1,234', '12.99.1', '-5', '10.000.000.001']) {
      expect(parseLiraToKurus(s), s).toBeNull()
    }
  })
})

describe('formatKurus', () => {
  it('writes lira the Turkish way', () => {
    expect(formatKurus(1_299_990)).toBe('12.999,90 ₺')
    expect(formatKurus(9_400)).toBe('94,00 ₺')
    expect(formatKurus(5)).toBe('0,05 ₺')
  })
})

describe('priceInput', () => {
  it('turns a kuruş amount from a link into the form text, and ignores junk', () => {
    expect(priceInput('1299990')).toBe('12.999,90')
    expect(parseLiraToKurus(priceInput('1299990'))).toBe(1_299_990)
    for (const bad of [undefined, '', 'abc', '-5', '0', '12.5']) expect(priceInput(bad)).toBe('')
  })
})

describe('summarizeProductUrl', () => {
  it('turns the last path segment into a readable product label', () => {
    expect(summarizeProductUrl('https://www.vatanbilgisayar.com/apple-airpods-pro.html')).toBe('apple airpods pro')
    expect(summarizeProductUrl('https://cashdiff-demo-store.vercel.app/p/kulaklik')).toBe('kulaklik')
    expect(summarizeProductUrl('https://www.mediamarkt.com.tr/tr/product/_sony-wh-1000xm5-123.html')).toBe(
      'sony wh 1000xm5 123',
    )
    expect(summarizeProductUrl('https://www.vatanbilgisayar.com/')).toBe('vatanbilgisayar.com')
  })
})

describe('productStoreForUrl', () => {
  it('keeps Amazon available for browsing only', () => {
    const url = 'https://www.amazon.com.tr/dp/example'
    expect(productStoreForUrl(url)).toBe('amazon')
    expect(classifyLink(url).kind).toBe('unsupported')
  })

  it('accepts known stores only on standard web links', () => {
    expect(productStoreForUrl('https://demo.cashdiff.com/products/audio')).toBe('demo')
    for (const url of [
      'invalid',
      'example://demo.cashdiff.com/',
      'https://demo.cashdiff.com.example.org/',
      'https://user@demo.cashdiff.com/',
      'https://demo.cashdiff.com:8443/',
    ]) {
      expect(productStoreForUrl(url)).toBeNull()
    }
  })
})
