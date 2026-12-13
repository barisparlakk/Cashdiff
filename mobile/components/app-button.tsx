import { Pressable, Text, type StyleProp, type ViewStyle } from 'react-native'
import { AppIcon, type AppIconName } from '@/components/app-icon'
import { brandFont, radii } from '@/constants/theme'
import { useTheme } from '@/features/theme/theme-provider'

// React Native's Button upper-cases its title on Android with the device's locale, so on an English
// phone Turkish "giriş" turns into "GIRIŞ" (dotless I). This button shows the title as written.
// On the yellow hero, switch to a navy fill or outline for contrast in both themes.
export function AppButton({
  compact,
  disabled,
  icon,
  kind = 'primary',
  onYellow = false,
  onPress,
  style,
  title,
}: {
  compact?: boolean
  disabled?: boolean
  icon?: AppIconName
  kind?: 'primary' | 'secondary'
  onYellow?: boolean
  onPress: () => void
  style?: StyleProp<ViewStyle>
  title: string
}) {
  const { colors } = useTheme()
  const primary = kind === 'primary'
  const fg = onYellow ? (primary ? colors.white : colors.navy) : primary ? colors.accentText : colors.text
  const fill = onYellow ? (primary ? colors.navy : 'transparent') : primary ? colors.yellow : colors.surfaceRaised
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
          backgroundColor: fill,
          borderColor: onYellow ? colors.navy : 'transparent',
          borderRadius: radii.pill,
          borderWidth: 2,
          flexDirection: 'row',
          gap: 8,
          justifyContent: 'center',
          minHeight: 44,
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
          flexShrink: 1,
          textAlign: 'center',
        }}
      >
        {title}
      </Text>
    </Pressable>
  )
}
