import { NetworkFeatureIndex } from '@/features/network/network-feature-index'
import { AccountFeatureIndex } from '@/features/account/account-feature-index'
import { ScrollView } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import React from 'react'
import { appStyles } from '@/constants/app-styles'

// Settings: the wallet. For now this is the template's Mobile Wallet Adapter panel (connect, sign in,
// sign a message, send a devnet memo), which proves the wallet flow on the emulator. The real
// wallet flow (Sign In With Solana → users.wallet_address) replaces it on Dec 8.
export default function SettingsScreen() {
  return (
    <SafeAreaView edges={['bottom']} style={appStyles.screen}>
      <ScrollView contentContainerStyle={[appStyles.stack, { paddingVertical: 16 }]}>
        <AccountFeatureIndex />
        <NetworkFeatureIndex />
      </ScrollView>
    </SafeAreaView>
  )
}
