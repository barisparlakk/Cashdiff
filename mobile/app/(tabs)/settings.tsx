import { useLocalSearchParams, useRouter } from 'expo-router'
import React from 'react'
import { ActivityIndicator, ScrollView, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { AppButton } from '@/components/app-button'
import { t } from '@/constants/copy'
import { signOutAndForgetPush } from '@/features/push/push-feature'
import {
  AppearanceCard,
  HelpPrivacyCard,
  NotificationsCard,
  SettingsGroup,
} from '@/features/settings/settings-sections'
import { useTheme } from '@/features/theme/theme-provider'
import { WalletFeature } from '@/features/wallet/wallet-feature'
import { WalletAccount } from '@/features/wallet/wallet-sign-in'
import { supabase, useSession } from '@/utils/supabase'

// Settings: grouped into wallet/account, appearance (System/Light/Dark), notifications (OS status +
// system settings), and help/privacy (FAQ, terms, privacy, contact). Legacy email sessions continue
// to work alongside wallet-first sessions (#127, INTERFACES §15).
export default function SettingsScreen() {
  const router = useRouter()
  const { returnToPurchase } = useLocalSearchParams<{ returnToPurchase?: string }>()
  const session = useSession()

  function resumePurchase() {
    if (returnToPurchase === '1' && router.canDismiss()) router.dismiss()
  }
  const { colors, ui } = useTheme()
  const email = session?.user.email || null

  return (
    <SafeAreaView edges={['bottom']} style={ui.screen}>
      <ScrollView contentContainerStyle={ui.content} keyboardShouldPersistTaps="handled">
        <SettingsGroup title={t.settings.sections.wallet}>
          {!supabase ? (
            <View style={ui.card}>
              <Text style={ui.danger}>{t.settings.notConfigured}</Text>
            </View>
          ) : session === undefined ? (
            <View style={ui.card}>
              <ActivityIndicator color={colors.accent} />
            </View>
          ) : session && email ? (
            <>
              <View style={ui.card}>
                <Text style={ui.text}>{t.settings.signedInAs.replace('{email}', email)}</Text>
                {/* local: end only this device's session, not the web's or the extension's (§7). */}
                <AppButton kind="secondary" onPress={() => void signOutAndForgetPush()} title={t.settings.signOut} />
              </View>
              <View style={ui.card}>
                <WalletFeature userId={session.user.id} />
              </View>
            </>
          ) : (
            <View style={ui.card}>
              <WalletAccount onSignedIn={resumePurchase} userId={session?.user.id ?? null} />
            </View>
          )}
        </SettingsGroup>

        <SettingsGroup title={t.settings.sections.appearance}>
          <AppearanceCard />
        </SettingsGroup>

        <SettingsGroup title={t.settings.sections.notifications}>
          <NotificationsCard />
        </SettingsGroup>

        <SettingsGroup title={t.settings.sections.legal}>
          <HelpPrivacyCard />
        </SettingsGroup>
      </ScrollView>
    </SafeAreaView>
  )
}
