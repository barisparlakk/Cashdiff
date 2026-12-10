import AsyncStorage from '@react-native-async-storage/async-storage'
import { createContext, PropsWithChildren, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { useColorScheme } from 'react-native'
import { AppUi, darkColors, darkUi, getColors, getUi, ThemeColors } from '@/constants/theme'
import { parseThemePreference, ResolvedTheme, resolveTheme, THEME_STORAGE_KEY, ThemePreference } from './theme-logic'

export interface ThemeContextValue {
  preference: ThemePreference
  resolved: ResolvedTheme
  isDark: boolean
  colors: ThemeColors
  ui: AppUi
  setPreference: (next: ThemePreference) => void
}

const defaultTheme: ThemeContextValue = {
  preference: 'system',
  resolved: 'dark',
  isDark: true,
  colors: darkColors,
  ui: darkUi,
  setPreference: () => {},
}

const ThemeContext = createContext<ThemeContextValue>(defaultTheme)

export function ThemeProvider({
  children,
  initialPreference = 'system',
}: PropsWithChildren<{ initialPreference?: ThemePreference }>) {
  const systemScheme = useColorScheme()
  const [preference, setPreferenceState] = useState<ThemePreference>(initialPreference)

  useEffect(() => {
    let active = true
    AsyncStorage.getItem(THEME_STORAGE_KEY)
      .then((raw) => {
        if (active && raw !== null) setPreferenceState(parseThemePreference(raw))
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [])

  const setPreference = useCallback((next: ThemePreference) => {
    setPreferenceState(next)
    void AsyncStorage.setItem(THEME_STORAGE_KEY, next).catch(() => {})
  }, [])

  const resolved = resolveTheme(preference, systemScheme)
  const themeColors = getColors(resolved)
  const themeUi = getUi(resolved)

  const value = useMemo<ThemeContextValue>(
    () => ({
      preference,
      resolved,
      isDark: resolved === 'dark',
      colors: themeColors,
      ui: themeUi,
      setPreference,
    }),
    [preference, resolved, setPreference, themeColors, themeUi],
  )

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}

export function useTheme(): ThemeContextValue {
  return useContext(ThemeContext)
}
