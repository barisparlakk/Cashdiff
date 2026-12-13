// Grouped list primitives and top Profile card for Settings. Kept free of native notification/router
// imports so wallet components can reuse them cleanly.
import { useEffect, useRef, useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import { AppIcon, type AppIconName } from '@/components/app-icon'
import { SectionTitle } from '@/components/section-title'
import { t } from '@/constants/copy'
import { brandFont, radii } from '@/constants/theme'
import { SeekerBadge } from '@/features/genesis/seeker-badge'
import { useTheme } from '@/features/theme/theme-provider'
import { shortAddress } from '@/features/wallet/wallet-logic'
import { copyToClipboard } from '@/utils/clipboard'

export function SettingsGroup({ children, title }: { children: React.ReactNode; title: string }) {
  return (
    <View style={{ gap: 10 }}>
      <SectionTitle>{title}</SectionTitle>
      {children}
    </View>
  )
}

export function SettingsListCard({ children }: { children: React.ReactNode }) {
  const { ui } = useTheme()
  return <View style={[ui.card, { gap: 0, paddingHorizontal: 16, paddingVertical: 4 }]}>{children}</View>
}

export function SettingsRow({
  accessibilityRole = 'button',
  danger,
  disabled,
  icon,
  label,
  onPress,
  right,
  subtitle,
  tone,
}: {
  accessibilityRole?: 'button' | 'link'
  danger?: boolean
  disabled?: boolean
  icon?: AppIconName
  label: string
  onPress?: () => void
  right?: React.ReactNode
  subtitle?: string
  tone?: 'accent'
}) {
  const { colors, ui } = useTheme()
  const labelColor = danger ? colors.down : tone === 'accent' ? colors.link : colors.text
  const content = (
    <View style={{ alignItems: 'center', flexDirection: 'row', gap: 10, paddingVertical: 12 }}>
      {icon ? <AppIcon color={danger ? colors.down : colors.muted} name={icon} size={18} /> : null}
      <View style={{ flex: 1, gap: 2 }}>
        <Text
          style={[
            ui.text,
            { color: labelColor, fontWeight: danger || tone === 'accent' ? '600' : '500' },
            accessibilityRole === 'link' && ui.link,
          ]}
        >
          {label}
        </Text>
        {subtitle ? <Text style={ui.small}>{subtitle}</Text> : null}
      </View>
      {right ?? (onPress ? <AppIcon color={colors.faint} name="chevronRight" size={18} /> : null)}
    </View>
  )

  if (!onPress) return content

  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole={accessibilityRole}
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => ({
        backgroundColor: pressed ? colors.surfaceRaised : 'transparent',
        borderRadius: 12,
        marginHorizontal: -8,
        opacity: disabled ? 0.5 : 1,
        paddingHorizontal: 8,
      })}
    >
      {content}
    </Pressable>
  )
}

/** Compact top profile card showing wallet short address, copy action, and Seeker Genesis badge. */
export function ProfileCard({ subtitle, wallet }: { subtitle?: string | null; wallet: string | null }) {
  const { colors, ui } = useTheme()
  const [copied, setCopied] = useState(false)
  const copyTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    return () => {
      if (copyTimer.current) clearTimeout(copyTimer.current)
    }
  }, [])

  function handleCopy(address: string) {
    if (!copyToClipboard(address)) return
    setCopied(true)
    if (copyTimer.current) clearTimeout(copyTimer.current)
    copyTimer.current = setTimeout(() => setCopied(false), 2_000)
  }

  const avatarText = wallet ? wallet.slice(0, 2) : null

  return (
    <View style={[ui.card, { gap: 10, padding: 14 }]}>
      <View style={{ alignItems: 'center', flexDirection: 'row', gap: 12 }}>
        <View
          style={{
            alignItems: 'center',
            backgroundColor: colors.accent,
            borderRadius: 22,
            height: 44,
            justifyContent: 'center',
            width: 44,
          }}
        >
          {avatarText ? (
            <Text style={{ color: colors.accentText, fontFamily: brandFont, fontSize: 16 }}>{avatarText}</Text>
          ) : (
            <AppIcon color={colors.accentText} name="wallet" size={20} />
          )}
        </View>

        <View style={{ flex: 1, gap: 2 }}>
          <Text numberOfLines={1} selectable style={{ color: colors.text, fontFamily: brandFont, fontSize: 18 }}>
            {wallet ? shortAddress(wallet) : (subtitle ?? t.settings.walletTitle)}
          </Text>
          <Text numberOfLines={1} style={ui.small}>
            {wallet && subtitle ? `${subtitle} · ${t.brand.network}` : t.brand.network}
          </Text>
        </View>

        {wallet ? (
          <Pressable
            accessibilityLabel={copied ? t.settings.copiedAddress : t.settings.copyAddress}
            accessibilityRole="button"
            onPress={() => handleCopy(wallet)}
            style={({ pressed }) => ({
              alignItems: 'center',
              backgroundColor: colors.surfaceRaised,
              borderRadius: radii.pill,
              flexDirection: 'row',
              gap: 6,
              minHeight: 44,
              opacity: pressed ? 0.75 : 1,
              paddingHorizontal: 12,
              paddingVertical: 10,
            })}
          >
            <AppIcon color={copied ? colors.up : colors.text} name={copied ? 'check' : 'copy'} size={14} />
            <Text style={{ color: copied ? colors.up : colors.text, fontSize: 12, fontWeight: '700' }}>
              {copied ? t.settings.copiedAddress : t.settings.copyAddress}
            </Text>
          </Pressable>
        ) : null}
      </View>

      {wallet ? <SeekerBadge wallet={wallet} /> : null}
    </View>
  )
}
