import { Pressable, Text, type StyleProp, type ViewStyle } from 'react-native'
import { AppIcon, type AppIconName } from '@/components/app-icon'
import { brandFont } from '@/constants/theme'
import { useTheme } from '@/features/theme/theme-provider'

// React Native's Button upper-cases its title on Android with the device's locale, so on an English
// phone Turkish "giriş" turns into "GIRIŞ" (dotless I). This button shows the title as written.
// Primary is the brand's yellow with navy text; secondary is a crisp raised surface adapting to the theme.
export function AppButton({
  compact,
  disabled,
  icon,
  kind = 'primary',
  onPress,
  style,
  title,
}: {
  compact?: boolean
  disabled?: boolean
  icon?: AppIconName
  kind?: 'primary' | 'secondary'
  onPress: () => void
  style?: StyleProp<ViewStyle>
  title: string
}) {
  const { colors } = useTheme()
  const primary = kind === 'primary'
  const fg = primary ? colors.accentText : colors.text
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
          backgroundColor: primary ? colors.accent : pressed ? colors.surfaceSubtle : colors.surfaceRaised,
          borderColor: primary ? colors.accent : colors.line,
          borderRadius: compact ? 12 : 14,
          borderWidth: 1,
          flexDirection: 'row',
          gap: 8,
          justifyContent: 'center',
          opacity: disabled ? 0.5 : pressed ? 0.84 : 1,
          paddingHorizontal: compact ? 14 : 18,
          paddingVertical: compact ? 9 : 14,
        },
        style,
      ]}
    >
      {icon ? <AppIcon color={fg} name={icon} size={compact ? 16 : 18} /> : null}
      <Text
        style={{
          color: fg,
          fontFamily: brandFont,
          fontSize: compact ? 14 : 16,
        }}
      >
        {title}
      </Text>
    </Pressable>
  )
}
