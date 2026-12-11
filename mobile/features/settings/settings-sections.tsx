// Grouped Settings sections: Appearance segmented control (System/Light/Dark), Notifications
// grouped rows (with explicit opt-in), and Help & Privacy grouped rows (FAQ, Terms, Privacy/KVKK, Contact).
import Constants from 'expo-constants'
import * as Notifications from 'expo-notifications'
import { useFocusEffect } from 'expo-router'
import { useCallback, useEffect, useState } from 'react'
import { AppState, Linking, Pressable, Text, View } from 'react-native'
import { AppIcon } from '@/components/app-icon'
import { Pill, PillTone } from '@/components/pill'
import { t } from '@/constants/copy'
import { normalizePermissionStatus, NotificationPermissionState } from '@/features/push/notification-status'
import { requestNotificationPermissionAndRegister } from '@/features/push/push-register'
import { THEME_OPTIONS, ThemePreference } from '@/features/theme/theme-logic'
import { useTheme } from '@/features/theme/theme-provider'
import { useWelcome } from '@/features/welcome/welcome-provider'
import { ProfileCard, SettingsGroup, SettingsListCard, SettingsRow } from './settings-list'

export { ProfileCard, SettingsGroup, SettingsListCard, SettingsRow }

export const LEGAL_URLS = {
  faq: 'https://www.cashdiff.com/#faq',
  terms: 'https://www.cashdiff.com/terms',
  privacy: 'https://www.cashdiff.com/privacy',
  contactEmail: 'iletisimselimsuna@gmail.com',
  contactMailto: 'mailto:iletisimselimsuna@gmail.com',
} as const

export function AppearanceCard() {
  const { colors, preference, setPreference } = useTheme()
  return (
    <View
      accessibilityRole="radiogroup"
      style={{
        backgroundColor: colors.surfaceRaised,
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
            style={({ pressed }) => ({
              alignItems: 'center',
              backgroundColor: selected ? colors.accent : 'transparent',
              borderRadius: 10,
              flex: 1,
              opacity: pressed ? 0.8 : 1,
              paddingVertical: 10,
            })}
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
  const [asking, setAsking] = useState(false)

  const readPermission = useCallback(async () => {
    try {
      const res = await Notifications.getPermissionsAsync()
      setStatus(normalizePermissionStatus(res.status))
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

  async function enableNotifications() {
    setAsking(true)
    try {
      const next = await requestNotificationPermissionAndRegister()
      setStatus(next)
    } catch {
      // Ignore native module failure.
    } finally {
      setAsking(false)
    }
  }

  return (
    <SettingsListCard>
      <SettingsRow
        icon="bell"
        label={t.settings.notificationsTitle}
        right={<Pill label={t.settings.notificationsStatus[status]} tone={permissionTone[status]} />}
      />
      {status === 'undetermined' ? (
        <>
          <View style={ui.divider} />
          <SettingsRow
            disabled={asking}
            label={t.settings.notificationsEnable}
            onPress={() => void enableNotifications()}
            tone="accent"
          />
        </>
      ) : null}
      <View style={ui.divider} />
      <SettingsRow label={t.settings.notificationsOpenOs} onPress={() => void Linking.openSettings()} />
    </SettingsListCard>
  )
}

export function HelpPrivacyCard() {
  const { colors, ui } = useTheme()
  const { replayWelcome } = useWelcome()
  const version = Constants.expoConfig?.version ?? '1.0.0'
  const items = [
    { label: t.settings.legalFaq, url: LEGAL_URLS.faq },
    { label: t.settings.legalTerms, url: LEGAL_URLS.terms },
    { label: t.settings.legalPrivacy, url: LEGAL_URLS.privacy },
    { label: t.settings.legalContact, subtitle: LEGAL_URLS.contactEmail, url: LEGAL_URLS.contactMailto },
  ]

  return (
    <>
      <SettingsListCard>
        <SettingsRow label={t.settings.replayWelcome} onPress={replayWelcome} />
        {items.map((item) => (
          <View key={item.label}>
            <View style={ui.divider} />
            <SettingsRow
              accessibilityRole="link"
              label={item.label}
              onPress={() => void Linking.openURL(item.url)}
              right={<AppIcon color={colors.faint} name="externalLink" size={16} />}
              subtitle={item.subtitle}
            />
          </View>
        ))}
      </SettingsListCard>
      <Text style={[ui.small, { marginTop: 4, textAlign: 'center' }]}>
        {t.settings.versionLabel.replace('{version}', version).replace('{network}', t.brand.network)}
      </Text>
    </>
  )
}
