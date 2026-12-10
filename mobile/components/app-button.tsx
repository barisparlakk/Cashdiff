import { Pressable, Text } from 'react-native'
import { brandFont } from '@/constants/theme'
import { useTheme } from '@/features/theme/theme-provider'

// React Native's Button upper-cases its title on Android with the device's locale, so on an English
// phone Turkish "giriş" turns into "GIRIŞ" (dotless I). This button shows the title as written.
// Primary is the brand's yellow with navy text; secondary is a crisp outline adapting to the theme.
export function AppButton({
  compact,
  disabled,
  kind = 'primary',
  onPress,
  title,
}: {
  compact?: boolean
  disabled?: boolean
  kind?: 'primary' | 'secondary'
  onPress: () => void
  title: string
}) {
  const { colors } = useTheme()
  const primary = kind === 'primary'
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => ({
        alignItems: 'center',
        backgroundColor: primary ? colors.accent : pressed ? colors.surfaceRaised : 'transparent',
        borderColor: primary ? colors.accent : colors.lineStrong,
        borderRadius: compact ? 10 : 14,
        borderWidth: 1,
        opacity: disabled ? 0.5 : pressed && primary ? 0.85 : 1,
        paddingHorizontal: compact ? 14 : 18,
        paddingVertical: compact ? 9 : 14,
      })}
    >
      <Text
        style={{
          color: primary ? colors.accentText : colors.text,
          fontFamily: brandFont,
          fontSize: compact ? 14 : 16,
        }}
      >
        {title}
      </Text>
    </Pressable>
  )
}
