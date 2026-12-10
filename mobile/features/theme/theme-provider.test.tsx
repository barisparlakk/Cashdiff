import AsyncStorage from '@react-native-async-storage/async-storage'
import { fireEvent, render, waitFor } from '@testing-library/react-native'
import { Pressable, Text, View } from 'react-native'
import { beforeEach, describe, expect, it } from 'vitest'
import { THEME_STORAGE_KEY } from './theme-logic'
import { ThemeProvider, useTheme } from './theme-provider'

function ThemeProbe() {
  const { preference, resolved, setPreference } = useTheme()
  return (
    <View>
      <Text testID="pref">{preference}</Text>
      <Text testID="resolved">{resolved}</Text>
      <Pressable onPress={() => setPreference('light')}>
        <Text>Set Light</Text>
      </Pressable>
      <Pressable onPress={() => setPreference('dark')}>
        <Text>Set Dark</Text>
      </Pressable>
      <Pressable onPress={() => setPreference('system')}>
        <Text>Set System</Text>
      </Pressable>
    </View>
  )
}

describe('ThemeProvider', () => {
  beforeEach(async () => {
    await AsyncStorage.clear()
  })

  it('loads the persisted preference from AsyncStorage', async () => {
    await AsyncStorage.setItem(THEME_STORAGE_KEY, 'light')
    const screen = await render(
      <ThemeProvider>
        <ThemeProbe />
      </ThemeProvider>,
    )
    await waitFor(() => expect(screen.getByTestId('pref').props.children).toBe('light'))
    expect(screen.getByTestId('resolved').props.children).toBe('light')
  })

  it('updates and persists theme preference changes', async () => {
    const screen = await render(
      <ThemeProvider>
        <ThemeProbe />
      </ThemeProvider>,
    )
    await fireEvent.press(screen.getByText('Set Light'))
    expect(screen.getByTestId('pref').props.children).toBe('light')
    expect(screen.getByTestId('resolved').props.children).toBe('light')
    expect(await AsyncStorage.getItem(THEME_STORAGE_KEY)).toBe('light')

    await fireEvent.press(screen.getByText('Set Dark'))
    expect(screen.getByTestId('pref').props.children).toBe('dark')
    expect(screen.getByTestId('resolved').props.children).toBe('dark')
    expect(await AsyncStorage.getItem(THEME_STORAGE_KEY)).toBe('dark')
  })
})
