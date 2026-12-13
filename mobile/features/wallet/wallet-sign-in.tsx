// Wallet-first sign-in (docs/INTERFACES.md §15, #127). The wallet is the account: Mobile Wallet
// Adapter's Sign In With Solana gives a signed message, Supabase's Web3 sign-in turns it into a
// session, and the same address is saved as the payout wallet. No email, no password.
import { useEffect, useRef, useState } from 'react'
import { Linking, Text, View } from 'react-native'
import { AppButton } from '@/components/app-button'
import { AppIcon } from '@/components/app-icon'
import { NetworkTag } from '@/components/wordmark'
import { t } from '@/constants/copy'
import { signOutAndForgetPush } from '@/features/push/push-feature'
import { ProfileCard, SettingsListCard, SettingsRow } from '@/features/settings/settings-list'
import { useTheme } from '@/features/theme/theme-provider'
import { supabase } from '@/utils/supabase'
import { useSavedWallet } from './use-saved-wallet'
import { proofErrorText, useWalletProof } from './use-wallet-proof'
import { WALLET_STORE_URL } from './wallet-logic'

/**
 * Settings' account section. Signed out: one compact card to sign in with the wallet. Signed in:
 * top profile card (wallet short address, copy, Seeker Genesis badge) + grouped sign-out row.
 */
export function WalletAccount({
  hint,
  onBusyChange,
  onSignedIn,
  userId,
}: {
  hint?: string
  /** Told when a sign-in starts and ends, so a form can hold its inputs while the wallet saves. */
  onBusyChange?: (busy: boolean) => void
  onSignedIn?: (accessToken: string) => void
  userId: string | null
}) {
  const { colors, ui } = useTheme()
  const prove = useWalletProof()
  const { saved, save } = useSavedWallet(userId)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [noWallet, setNoWallet] = useState(false)
  const mounted = useRef(true)
  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])

  async function signIn() {
    if (!supabase) return setError(t.settings.notConfigured)
    if (busy) return
    setBusy(true)
    onBusyChange?.(true)
    setError(null)
    setNoWallet(false)
    try {
      const result = await prove()
      // The card was closed while the wallet was open: don't create a session nobody asked for.
      if (!mounted.current) return
      if (!result.ok) {
        setNoWallet(result.error === 'no_wallet')
        return setError(proofErrorText(result.error))
      }
      const { proof } = result

      const { data, error: authError } = await supabase.auth.signInWithWeb3({
        chain: 'solana',
        message: proof.message,
        signature: proof.signature,
      })
      if (authError || !data.user || !data.session?.access_token) {
        return setError(t.settings.walletSignInFailed)
      }

      // The account is the wallet, and refunds go to the same wallet.
      const saveError = await save(proof.address, data.user.id)
      if (saveError) {
        // Without a payout wallet the account can't be protected, so don't leave it signed in.
        await signOutAndForgetPush()
        return setError(saveError === 'taken' ? t.settings.walletTaken : t.settings.walletSaveFailed)
      }
      if (mounted.current) onSignedIn?.(data.session.access_token)
    } finally {
      if (mounted.current) setBusy(false)
      onBusyChange?.(false)
    }
  }

  if (!userId) {
    return (
      <View style={ui.card}>
        <View style={{ alignItems: 'center', flexDirection: 'row', gap: 12 }}>
          <View style={[ui.iconTile, { backgroundColor: colors.yellow, borderRadius: 21 }]}>
            <AppIcon color={colors.navy} name="wallet" size={20} />
          </View>
          <View style={{ flex: 1 }}>
            <View style={[ui.row, { flexWrap: 'wrap' }]}>
              <Text style={ui.h2}>{t.settings.signInTitle}</Text>
              <NetworkTag label={t.brand.network} />
            </View>
          </View>
        </View>
        <Text style={ui.muted}>{hint ?? t.settings.signInHint}</Text>
        <View style={{ gap: 8 }}>
          {t.settings.walletTips.map((tip) => (
            <View key={tip} style={{ alignItems: 'flex-start', flexDirection: 'row', gap: 8 }}>
              <AppIcon color={colors.accentEmphasis} name="check" size={16} />
              <Text style={[ui.small, { flex: 1 }]}>{tip}</Text>
            </View>
          ))}
        </View>
        <AppButton
          disabled={busy}
          icon="wallet"
          onPress={() => void signIn()}
          title={busy ? t.settings.walletWorking : t.settings.walletConnect}
        />
        {error ? <Text style={ui.danger}>{error}</Text> : null}
        {noWallet ? (
          <AppButton
            kind="secondary"
            onPress={() => void Linking.openURL(WALLET_STORE_URL)}
            title={t.settings.walletGetApp}
          />
        ) : null}
      </View>
    )
  }

  return (
    <View style={{ gap: 12 }}>
      <ProfileCard wallet={saved ?? null} />
      {saved === null && !busy ? <Text style={ui.danger}>{t.settings.walletSaveFailed}</Text> : null}
      <SettingsListCard>
        {/* local: end only this device's session (§7). */}
        <SettingsRow danger label={t.settings.signOut} onPress={() => void signOutAndForgetPush()} />
      </SettingsListCard>
      {error ? <Text style={ui.danger}>{error}</Text> : null}
    </View>
  )
}
