import { ActivityIndicator, ScrollView, Text, View } from 'react-native'
import { AppButton } from '@/components/app-button'
import { SafeAreaView } from 'react-native-safe-area-context'
import React from 'react'
import { t } from '@/constants/copy'
import { colors, ui } from '@/constants/theme'
import { signOutAndForgetPush } from '@/features/push/push-feature'
import { WalletFeature } from '@/features/wallet/wallet-feature'
import { WalletAccount } from '@/features/wallet/wallet-sign-in'
import { supabase, useSession } from '@/utils/supabase'

// Settings: the account is the wallet (Sign In With Solana, §15, #127), and refunds go to it.
// A session that began with an email code before the app went wallet-first keeps working: it shows
// the email and links a payout wallet the old way.
export default function SettingsScreen() {
  const session = useSession()
  const email = session?.user.email || null

  return (
    <SafeAreaView edges={['bottom']} style={ui.screen}>
      <ScrollView contentContainerStyle={ui.content} keyboardShouldPersistTaps="handled">
        {!supabase ? (
          <Text style={ui.danger}>{t.settings.notConfigured}</Text>
        ) : session === undefined ? (
          <ActivityIndicator color={colors.yellow} />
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
            <WalletAccount userId={session?.user.id ?? null} />
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  )
}
