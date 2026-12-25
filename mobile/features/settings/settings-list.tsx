// Grouped list primitives and top Profile card for Settings. Kept free of native notification/router
// imports so wallet components can reuse them cleanly.
import { useEffect, useRef, useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import { AppIcon } from '@/components/app-icon'
import { SectionTitle } from '@/components/section-title'
import { t } from '@/constants/copy'
import { fonts, radii } from '@/constants/theme'
import { SeekerBadge } from '@/features/genesis/seeker-badge'
import { useTheme } from '@/features/theme/theme-provider'
import { shortAddress } from '@/features/wallet/wallet-logic'
import { copyToClipboard } from '@/utils/clipboard'

export function SettingsGroup({ children, title }: { children: React.ReactNode; title: string }) {
  return (
    <View style={{ gap: 12 }}>
      <SectionTitle>{title}</SectionTitle>
      {children}
    </View>
  )
}

export function SettingsListCard({ children }: { children: React.ReactNode }) {
  const { ui } = useTheme()
  return <View style={[ui.list, { borderTopColor: ui.rule.borderTopColor, borderTopWidth: 1 }]}>{children}</View>
}

export function SettingsRow({
  accessibilityRole = 'button',
  danger,
  disabled,
  label,
  onPress,
  right,
  subtitle,
  tone,
}: {
  accessibilityRole?: 'button' | 'link'
  danger?: boolean
  disabled?: boolean
  label: string
  onPress?: () => void
  right?: React.ReactNode
  subtitle?: string
  tone?: 'accent'
}) {
  const { colors, ui } = useTheme()
  const labelColor = danger ? colors.down : tone === 'accent' ? colors.link : colors.text
  const content = (
    <View style={{ alignItems: 'center', flexDirection: 'row', gap: 12, minHeight: 56, paddingVertical: 12 }}>
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={[ui.text, { color: labelColor }, (danger || tone === 'accent') && { fontFamily: fonts.semibold }]}>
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
        backgroundColor: pressed ? colors.surfaceSubtle : 'transparent',
        opacity: disabled ? 0.55 : 1,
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

  return (
    <View style={[ui.card, { gap: 8 }]}>
      <View style={{ alignItems: 'center', flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
        <View style={{ flexGrow: 1, flexShrink: 1, gap: 2 }}>
          <Text numberOfLines={1} selectable style={ui.h2}>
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
              borderRadius: radii.button,
              justifyContent: 'center',
              minHeight: 48,
              opacity: pressed ? 0.75 : 1,
              paddingHorizontal: 16,
              paddingVertical: 10,
            })}
          >
            <Text style={[ui.label, { color: colors.text }]}>
              {copied ? t.settings.copiedAddress : t.settings.copyAddress}
            </Text>
          </Pressable>
        ) : null}
      </View>

      {wallet ? <SeekerBadge wallet={wallet} /> : null}
    </View>
  )
}
