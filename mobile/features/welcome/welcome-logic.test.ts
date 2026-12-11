import { describe, expect, it } from 'vitest'
import { clampWelcomeStep, isDeepLinkEntry, isTrackDeepLinkUrl, isWelcomeSeen } from './welcome-logic'

describe('welcome-logic', () => {
  it('recognizes seen values stored in AsyncStorage', () => {
    expect(isWelcomeSeen('1')).toBe(true)
    expect(isWelcomeSeen('true')).toBe(true)
    expect(isWelcomeSeen(null)).toBe(false)
    expect(isWelcomeSeen(undefined)).toBe(false)
    expect(isWelcomeSeen('0')).toBe(false)
    expect(isWelcomeSeen('')).toBe(false)
  })

  it('detects track deep links and share URLs while ignoring normal launches', () => {
    expect(isTrackDeepLinkUrl('cashdiff://track?url=https%3A%2F%2Fdemo.cashdiff.com%2Fp%2F1')).toBe(true)
    expect(isTrackDeepLinkUrl('cashdiff:///track?url=https%3A%2F%2Fdemo.cashdiff.com%2Fp%2F1')).toBe(true)
    expect(isTrackDeepLinkUrl('https://www.cashdiff.com/track?url=https%3A%2F%2Fdemo.cashdiff.com')).toBe(true)
    expect(isTrackDeepLinkUrl('exp://192.168.1.5:8081/--/track?url=https%3A%2F%2Fdemo.cashdiff.com')).toBe(true)
    expect(isTrackDeepLinkUrl('cashdiff://dataUrl=cashdiffShareKey#text')).toBe(true)

    expect(isTrackDeepLinkUrl(null)).toBe(false)
    expect(isTrackDeepLinkUrl('')).toBe(false)
    expect(isTrackDeepLinkUrl('cashdiff://')).toBe(false)
    expect(isTrackDeepLinkUrl('exp+cashdiff://expo-development-client/?url=http%3A%2F%2F192.168.1.5%3A8081')).toBe(
      false,
    )
  })

  it('detects deep-link or share-intent entry from any signal', () => {
    expect(isDeepLinkEntry({ hasShareIntent: true })).toBe(true)
    expect(isDeepLinkEntry({ pathname: '/track' })).toBe(true)
    expect(isDeepLinkEntry({ initialUrl: 'cashdiff://track?url=https://demo.cashdiff.com' })).toBe(true)
    expect(isDeepLinkEntry({ hasShareIntent: false, initialUrl: null, pathname: '/' })).toBe(false)
  })

  it('clamps card step indices safely', () => {
    expect(clampWelcomeStep(-1)).toBe(0)
    expect(clampWelcomeStep(0)).toBe(0)
    expect(clampWelcomeStep(1.4)).toBe(1)
    expect(clampWelcomeStep(1.6)).toBe(2)
    expect(clampWelcomeStep(99)).toBe(2)
    expect(clampWelcomeStep(Number.NaN)).toBe(0)
  })
})
