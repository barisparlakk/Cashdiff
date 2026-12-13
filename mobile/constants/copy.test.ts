import { describe, expect, it } from 'vitest'
import { copy, pickLang } from './copy'

describe('pickLang', () => {
  it('gives Turkish to Turkish phones', () => {
    expect(pickLang('tr-TR')).toBe('tr')
    expect(pickLang('tr_TR')).toBe('tr')
    expect(pickLang('tr')).toBe('tr')
  })

  it('gives English to every other phone', () => {
    expect(pickLang('en-US')).toBe('en')
    expect(pickLang('de_DE')).toBe('en')
    expect(pickLang('trv-TW')).toBe('en')
  })

  it('stays Turkish when the locale cannot be read', () => {
    expect(pickLang(null)).toBe('tr')
    expect(pickLang('')).toBe('tr')
  })

  it('lets EXPO_PUBLIC_APP_LANG override the phone', () => {
    expect(pickLang('tr-TR', 'en')).toBe('en')
    expect(pickLang('en-US', 'TR')).toBe('tr')
    expect(pickLang('en-US', 'fr')).toBe('en')
  })
})

/** Every string path in the Turkish copy, with arrays walked by index. */
function paths(value: unknown, prefix = ''): string[] {
  if (value && typeof value === 'object') {
    return Object.entries(value).flatMap(([key, child]) => paths(child, prefix ? `${prefix}.${key}` : key))
  }
  return [prefix]
}

describe('copy', () => {
  it('has English for every Turkish string', () => {
    expect(paths(copy.en).sort()).toEqual(paths(copy.tr).sort())
  })
})
