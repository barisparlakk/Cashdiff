// Persisted theme preference (System / Light / Dark): pure rules, tested without React or native storage.

export type ThemePreference = 'system' | 'light' | 'dark'
export type ResolvedTheme = 'light' | 'dark'

export const THEME_STORAGE_KEY = 'cashdiff.themePreference'
export const THEME_OPTIONS: readonly ThemePreference[] = ['system', 'light', 'dark']

/** Reads a stored preference string, falling back safely to 'system'. */
export function parseThemePreference(raw: string | null | undefined): ThemePreference {
  if (raw === 'light' || raw === 'dark' || raw === 'system') return raw
  return 'system'
}

/** Resolves the active light/dark palette from the user's choice and the OS color scheme. */
export function resolveTheme(
  preference: ThemePreference,
  systemScheme: 'light' | 'dark' | null | undefined,
): ResolvedTheme {
  if (preference === 'light' || preference === 'dark') return preference
  return systemScheme === 'light' ? 'light' : 'dark'
}

/** Status bar ink contrast: light icons on dark surfaces, dark icons on light surfaces. */
export function statusBarStyleFor(resolved: ResolvedTheme): 'light' | 'dark' {
  return resolved === 'dark' ? 'light' : 'dark'
}
