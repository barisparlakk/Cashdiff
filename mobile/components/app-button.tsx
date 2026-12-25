import { Pressable, Text, type StyleProp, type ViewStyle } from 'react-native'
import { fonts, radii } from '@/constants/theme'
import { useTheme } from '@/features/theme/theme-provider'

// React Native's Button upper-cases its title on Android with the device's locale, so on an English
// phone Turkish "giriş" turns into "GIRIŞ" (dotless I). This button shows the title as written.
export function AppButton({
  compact,
  disabled,
  kind = 'primary',
  onPress,
  style,
  title,
}: {
  compact?: boolean
  disabled?: boolean
  kind?: 'primary' | 'secondary'
  onPress: () => void
  style?: StyleProp<ViewStyle>
  title: string
}) {
  const { colors } = useTheme()
  const primary = kind === 'primary'
  return (
    <Pressable
      accessibilityLabel={title}
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        {
          alignItems: 'center',
          backgroundColor: primary ? colors.accent : colors.surfaceRaised,
          borderRadius: radii.button,
          justifyContent: 'center',
          minHeight: compact ? 48 : 54,
          opacity: disabled ? 0.55 : pressed ? 0.84 : 1,
          paddingHorizontal: 18,
          paddingVertical: compact ? 10 : 14,
        },
        style,
      ]}
    >
      <Text
        style={{
          color: primary ? colors.accentText : colors.text,
          fontFamily: fonts.semibold,
          fontSize: compact ? 15 : 16,
          textAlign: 'center',
        }}
      >
        {title}
      </Text>
    </Pressable>
  )
}
