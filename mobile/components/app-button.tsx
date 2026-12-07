import { Pressable, Text } from 'react-native'
import { brandFont, colors } from '@/constants/theme'

// React Native's Button upper-cases its title on Android with the device's locale, so on an English
// phone Turkish "giriş" turns into "GIRIŞ" (dotless I). This button shows the title as written.
// Primary is the brand's yellow with navy text; secondary is an outline for the navy screens.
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
        backgroundColor: primary ? colors.yellow : pressed ? colors.cardRaised : 'transparent',
        borderColor: primary ? colors.yellow : colors.line,
        borderRadius: 14,
        borderWidth: 1,
        opacity: disabled ? 0.5 : pressed && primary ? 0.85 : 1,
        paddingHorizontal: 18,
        paddingVertical: 14,
      })}
    >
      <Text style={{ color: primary ? colors.navy : colors.text, fontFamily: brandFont, fontSize: 16 }}>{title}</Text>
    </Pressable>
  )
}
