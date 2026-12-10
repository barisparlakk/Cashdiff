import { describe, expect, it } from 'vitest'
import { normalizePermissionStatus } from './notification-status'

describe('notification-status', () => {
  it('normalizes Expo permission statuses into granted, denied, or undetermined', () => {
    expect(normalizePermissionStatus('granted')).toBe('granted')
    expect(normalizePermissionStatus('denied')).toBe('denied')
    expect(normalizePermissionStatus('undetermined')).toBe('undetermined')
    expect(normalizePermissionStatus(undefined)).toBe('undetermined')
    expect(normalizePermissionStatus(null)).toBe('undetermined')
  })
})
