import { ActivityIndicator, ScrollView, Text, View } from 'react-native'
import { AppButton } from '@/components/app-button'
import { SafeAreaView } from 'react-native-safe-area-context'
import React from 'react'
import { appStyles } from '@/constants/app-styles'
import { t } from '@/constants/copy'
import { EmailSignIn } from '@/features/wallet/email-sign-in'
import { WalletFeature } from '@/features/wallet/wallet-feature'
import { supabase, useSession } from '@/utils/supabase'

// Settings: who you are (email code, §7) and where refunds go (payout wallet, §15).
export default function SettingsScreen() {
  const session = useSession()

  return (
    <SafeAreaView edges={['bottom']} style={appStyles.screen}>
      <ScrollView contentContainerStyle={[appStyles.stack, { gap: 24, paddingVertical: 16 }]}>
        {!supabase ? (
          <Text style={appStyles.textDanger}>{t.settings.notConfigured}</Text>
        ) : session === undefined ? (
          <ActivityIndicator />
        ) : session ? (
          <View style={appStyles.stack}>
            <Text>{t.settings.signedInAs.replace('{email}', session.user.email ?? '')}</Text>
            {/* local: end only this device's session, not the web's or the extension's (§7). */}
            <AppButton
              kind="secondary"
              onPress={() => supabase?.auth.signOut({ scope: 'local' })}
              title={t.settings.signOut}
            />
          </View>
        ) : (
          <EmailSignIn />
        )}
        <WalletFeature userId={session?.user.id ?? null} />
      </ScrollView>
    </SafeAreaView>
  )
}
