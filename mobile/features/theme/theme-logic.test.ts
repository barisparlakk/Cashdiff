import { describe, expect, it } from 'vitest'
import { parseThemePreference, resolveTheme, statusBarStyleFor } from './theme-logic'

describe('theme-logic', () => {
  it('parses valid preferences and defaults invalid or missing values to system', () => {
    expect(parseThemePreference('system')).toBe('system')
    expect(parseThemePreference('light')).toBe('light')
    expect(parseThemePreference('dark')).toBe('dark')
    expect(parseThemePreference(null)).toBe('system')
    expect(parseThemePreference(undefined)).toBe('system')
    expect(parseThemePreference('sepia')).toBe('system')
  })

  it('resolves explicit light and dark overrides regardless of system scheme', () => {
    expect(resolveTheme('light', 'dark')).toBe('light')
    expect(resolveTheme('dark', 'light')).toBe('dark')
    expect(resolveTheme('light', null)).toBe('light')
    expect(resolveTheme('dark', undefined)).toBe('dark')
  })

  it('follows the system color scheme when set to system, defaulting unknown to dark', () => {
    expect(resolveTheme('system', 'light')).toBe('light')
    expect(resolveTheme('system', 'dark')).toBe('dark')
    expect(resolveTheme('system', null)).toBe('dark')
    expect(resolveTheme('system', undefined)).toBe('dark')
  })

  it('picks contrasting status bar icon style for each resolved theme', () => {
    expect(statusBarStyleFor('dark')).toBe('light')
    expect(statusBarStyleFor('light')).toBe('dark')
  })
})
