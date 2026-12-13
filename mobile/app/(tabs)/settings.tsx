import { useLocalSearchParams, useRouter } from 'expo-router'
import React from 'react'
import { ActivityIndicator, ScrollView, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { t } from '@/constants/copy'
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

// Settings: top profile card (wallet short address, copy, Seeker Genesis badge), segmented theme
// switch (System/Light/Dark), and compact grouped lists for Notifications and Help & Privacy.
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
      <ScrollView contentContainerStyle={[ui.content, { gap: 22 }]} keyboardShouldPersistTaps="handled">
        {!supabase ? (
          <View style={ui.card}>
            <Text style={ui.danger}>{t.settings.notConfigured}</Text>
          </View>
        ) : session === undefined ? (
          <View style={ui.card}>
            <ActivityIndicator color={colors.accent} />
          </View>
        ) : session && email ? (
          <WalletFeature email={email} userId={session.user.id} />
        ) : (
          <WalletAccount onSignedIn={resumePurchase} userId={session?.user.id ?? null} />
        )}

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
