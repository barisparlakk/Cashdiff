import { Pressable, Text } from 'react-native'

// React Native's Button upper-cases its title on Android with the device's locale, so on an English
// phone Turkish "giriş" turns into "GIRIŞ" (dotless I). This button shows the title as written.
export function AppButton({
  disabled,
  kind = 'primary',
  onPress,
  title,
}: {
  disabled?: boolean
  kind?: 'primary' | 'secondary'
  onPress: () => void
  title: string
}) {
  const primary = kind === 'primary'
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => ({
        alignItems: 'center',
        backgroundColor: primary ? '#1b6b30' : 'transparent',
        borderColor: '#1b6b30',
        borderRadius: 8,
        borderWidth: 1,
        opacity: disabled ? 0.5 : pressed ? 0.8 : 1,
        paddingHorizontal: 16,
        paddingVertical: 12,
      })}
    >
      <Text style={{ color: primary ? '#ffffff' : '#1b6b30', fontSize: 16, fontWeight: '600' }}>{title}</Text>
    </Pressable>
  )
}
