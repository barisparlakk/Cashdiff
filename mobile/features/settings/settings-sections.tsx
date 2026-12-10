// Grouped Settings cards: Appearance (persisted System/Light/Dark), Notifications (OS permission
// status + system settings link), and Help & Privacy (FAQ, Terms, Privacy/KVKK, Contact).
import Constants from 'expo-constants'
import * as Notifications from 'expo-notifications'
import { useFocusEffect } from 'expo-router'
import { useCallback, useEffect, useState } from 'react'
import { AppState, Linking, Pressable, Text, View } from 'react-native'
import { AppButton } from '@/components/app-button'
import { Pill, PillTone } from '@/components/pill'
import { t } from '@/constants/copy'
import {
  canPromptForPermission,
  normalizePermissionStatus,
  NotificationPermissionState,
} from '@/features/push/notification-status'
import { THEME_OPTIONS, ThemePreference } from '@/features/theme/theme-logic'
import { useTheme } from '@/features/theme/theme-provider'

export const LEGAL_URLS = {
  faq: 'https://www.cashdiff.com/#faq',
  terms: 'https://www.cashdiff.com/terms',
  privacy: 'https://www.cashdiff.com/privacy',
  contactEmail: 'iletisimselimsuna@gmail.com',
  contactMailto: 'mailto:iletisimselimsuna@gmail.com',
} as const

export function SettingsGroup({ children, title }: { children: React.ReactNode; title: string }) {
  const { ui } = useTheme()
  return (
    <View style={{ gap: 8 }}>
      <Text style={[ui.label, { marginLeft: 4 }]}>{title}</Text>
      {children}
    </View>
  )
}

export function AppearanceCard() {
  const { colors, preference, setPreference, ui } = useTheme()
  return (
    <View style={ui.card}>
      <View style={{ gap: 2 }}>
        <Text style={ui.h3}>{t.settings.themeTitle}</Text>
        <Text style={ui.small}>{t.settings.themeHint}</Text>
      </View>
      <View
        accessibilityRole="radiogroup"
        style={{
          backgroundColor: colors.surfaceSubtle,
          borderColor: colors.line,
          borderRadius: 14,
          borderWidth: 1,
          flexDirection: 'row',
          gap: 4,
          padding: 4,
        }}
      >
        {THEME_OPTIONS.map((option: ThemePreference) => {
          const selected = preference === option
          return (
            <Pressable
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              key={option}
              onPress={() => setPreference(option)}
              style={{
                alignItems: 'center',
                backgroundColor: selected ? colors.accent : 'transparent',
                borderRadius: 10,
                flex: 1,
                paddingVertical: 10,
              }}
            >
              <Text
                style={{
                  color: selected ? colors.accentText : colors.text,
                  fontSize: 14,
                  fontWeight: selected ? '700' : '600',
                }}
              >
                {t.settings.themeOptions[option]}
              </Text>
            </Pressable>
          )
        })}
      </View>
    </View>
  )
}

const permissionTone: Record<NotificationPermissionState, PillTone> = {
  granted: 'up',
  denied: 'down',
  undetermined: 'muted',
}

export function NotificationsCard() {
  const { ui } = useTheme()
  const [status, setStatus] = useState<NotificationPermissionState>('undetermined')
  const [canAskAgain, setCanAskAgain] = useState<boolean>(true)
  const [busy, setBusy] = useState(false)

  const readPermission = useCallback(async () => {
    try {
      const res = await Notifications.getPermissionsAsync()
      setStatus(normalizePermissionStatus(res.status))
      setCanAskAgain(res.canAskAgain ?? true)
    } catch {
      // Leave current state when native module is unavailable.
    }
  }, [])

  useFocusEffect(
    useCallback(() => {
      void readPermission()
    }, [readPermission]),
  )

  useEffect(() => {
    const sub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') void readPermission()
    })
    return () => sub.remove()
  }, [readPermission])

  async function requestPermission() {
    setBusy(true)
    try {
      const res = await Notifications.requestPermissionsAsync()
      setStatus(normalizePermissionStatus(res.status))
      setCanAskAgain(res.canAskAgain ?? false)
    } catch {
      // Ignore native prompt failures.
    } finally {
      setBusy(false)
    }
  }

  const showPromptButton = canPromptForPermission(status, canAskAgain)

  return (
    <View style={ui.card}>
      <View style={ui.row}>
        <Text style={ui.h3}>{t.settings.notificationsTitle}</Text>
        <Pill label={t.settings.notificationsStatus[status]} tone={permissionTone[status]} />
      </View>
      <Text style={ui.muted}>{t.settings.notificationsHint[status]}</Text>
      {showPromptButton ? (
        <AppButton disabled={busy} onPress={() => void requestPermission()} title={t.settings.notificationsAllow} />
      ) : null}
      <AppButton
        compact
        kind="secondary"
        onPress={() => void Linking.openSettings()}
        title={t.settings.notificationsOpenOs}
      />
    </View>
  )
}

export function HelpPrivacyCard() {
  const { colors, ui } = useTheme()
  const version = Constants.expoConfig?.version ?? '1.0.0'
  const items = [
    { label: t.settings.legalFaq, url: LEGAL_URLS.faq },
    { label: t.settings.legalTerms, url: LEGAL_URLS.terms },
    { label: t.settings.legalPrivacy, url: LEGAL_URLS.privacy },
    { label: t.settings.legalContact, subtitle: LEGAL_URLS.contactEmail, url: LEGAL_URLS.contactMailto },
  ]

  return (
    <>
      <View style={[ui.card, { gap: 0, paddingVertical: 6 }]}>
        {items.map((item, idx) => (
          <View key={item.label}>
            {idx > 0 ? <View style={ui.divider} /> : null}
            <Pressable
              accessibilityLabel={item.label}
              accessibilityRole="link"
              onPress={() => void Linking.openURL(item.url)}
              style={({ pressed }) => [
                ui.row,
                {
                  backgroundColor: pressed ? colors.surfaceRaised : 'transparent',
                  borderRadius: 10,
                  marginHorizontal: -8,
                  paddingHorizontal: 8,
                  paddingVertical: 12,
                },
              ]}
            >
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={ui.text}>{item.label}</Text>
                {item.subtitle ? <Text style={ui.small}>{item.subtitle}</Text> : null}
              </View>
              <Text importantForAccessibility="no" style={{ color: colors.muted, fontSize: 20, lineHeight: 20 }}>
                ›
              </Text>
            </Pressable>
          </View>
        ))}
      </View>
      <Text style={[ui.small, { textAlign: 'center' }]}>
        {t.settings.versionLabel.replace('{version}', version).replace('{network}', t.brand.network)}
      </Text>
    </>
  )
}
