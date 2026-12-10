import { describe, expect, it } from 'vitest'
import { canPromptForPermission, normalizePermissionStatus } from './notification-status'

describe('notification-status', () => {
  it('normalizes Expo permission statuses into granted, denied, or undetermined', () => {
    expect(normalizePermissionStatus('granted')).toBe('granted')
    expect(normalizePermissionStatus('denied')).toBe('denied')
    expect(normalizePermissionStatus('undetermined')).toBe('undetermined')
    expect(normalizePermissionStatus(undefined)).toBe('undetermined')
    expect(normalizePermissionStatus(null)).toBe('undetermined')
  })

  it('only prompts directly when undetermined and OS still allows prompting', () => {
    expect(canPromptForPermission('undetermined', true)).toBe(true)
    expect(canPromptForPermission('undetermined', undefined)).toBe(true)
    expect(canPromptForPermission('undetermined', false)).toBe(false)
    expect(canPromptForPermission('granted', true)).toBe(false)
    expect(canPromptForPermission('denied', true)).toBe(false)
  })
})
