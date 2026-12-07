import { ActivityIndicator, ScrollView, Text, View } from 'react-native'
import { AppButton } from '@/components/app-button'
import { SafeAreaView } from 'react-native-safe-area-context'
import React from 'react'
import { t } from '@/constants/copy'
import { colors, ui } from '@/constants/theme'
import { EmailSignIn } from '@/features/wallet/email-sign-in'
import { WalletFeature } from '@/features/wallet/wallet-feature'
import { supabase, useSession } from '@/utils/supabase'

// Settings: who you are (email code, §7) and where refunds go (payout wallet, §15).
export default function SettingsScreen() {
  const session = useSession()

  return (
    <SafeAreaView edges={['bottom']} style={ui.screen}>
      <ScrollView contentContainerStyle={ui.content} keyboardShouldPersistTaps="handled">
        {!supabase ? (
          <Text style={ui.danger}>{t.settings.notConfigured}</Text>
        ) : session === undefined ? (
          <ActivityIndicator color={colors.yellow} />
        ) : session ? (
          <View style={ui.card}>
            <Text style={ui.text}>{t.settings.signedInAs.replace('{email}', session.user.email ?? '')}</Text>
            {/* local: end only this device's session, not the web's or the extension's (§7). */}
            <AppButton
              kind="secondary"
              onPress={() => supabase?.auth.signOut({ scope: 'local' })}
              title={t.settings.signOut}
            />
          </View>
        ) : (
          <View style={ui.card}>
            <EmailSignIn />
          </View>
        )}
        <View style={ui.card}>
          <WalletFeature userId={session?.user.id ?? null} />
        </View>
      </ScrollView>
    </SafeAreaView>
  )
}
