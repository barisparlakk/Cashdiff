// Wallet-first sign-in (docs/INTERFACES.md §15, #127). The wallet is the account: Mobile Wallet
// Adapter's Sign In With Solana gives a signed message, Supabase's Web3 sign-in turns it into a
// session, and the same address is saved as the payout wallet. No email, no password.
//
// Supabase checks the signed message itself (auth server, grant_type=web3): the URI must be https
// and on the project's allowed redirect URLs, the domain must match the URI's host, the Chain ID
// must be solana:devnet (or another solana: network), and Issued At must be within the last
// 10 minutes. AppConfig.identity.uri is https://www.cashdiff.com.
import { useState } from 'react'
import { Text, View } from 'react-native'
import { AppButton } from '@/components/app-button'
import { t } from '@/constants/copy'
import { colors, ui } from '@/constants/theme'
import { signOutAndForgetPush } from '@/features/push/push-feature'
import { SeekerBadge } from '@/features/genesis/seeker-badge'
import { supabase } from '@/utils/supabase'
import { useSavedWallet } from './use-saved-wallet'
import { proofErrorText, useWalletProof } from './use-wallet-proof'
import { shortAddress } from './wallet-logic'

/**
 * Settings' account card. Signed out: one button that signs in with the wallet. Signed in: the
 * wallet refunds go to, the Seeker badge and sign-out. Stays mounted across sign-in, so the save
 * right after it lands on the same screen.
 */
export function WalletAccount({ userId }: { userId: string | null }) {
  const prove = useWalletProof()
  const { saved, save } = useSavedWallet(userId)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function signIn() {
    if (!supabase) return setError(t.settings.notConfigured)
    setBusy(true)
    setError(null)
    try {
      const result = await prove()
      if (!result.ok) return setError(proofErrorText(result.error))
      const { proof } = result

      const { data, error: authError } = await supabase.auth.signInWithWeb3({
        chain: 'solana',
        message: proof.message,
        signature: proof.signature,
      })
      if (authError || !data.user) {
        // GoTrue's text says which check failed (provider off, URI not allowed, message too old…).
        console.warn('web3 sign-in', authError?.message ?? 'no user')
        return setError(t.settings.walletSignInFailed)
      }

      // The account is the wallet, and refunds go to the same wallet.
      const saveError = await save(proof.address, data.user.id)
      if (saveError) {
        // Without a payout wallet the account can't be protected, so don't leave it signed in.
        await signOutAndForgetPush()
        setError(saveError === 'taken' ? t.settings.walletTaken : t.settings.walletSaveFailed)
      }
    } finally {
      setBusy(false)
    }
  }

  if (!userId) {
    return (
      <View style={{ gap: 10 }}>
        <Text style={ui.h2}>{t.settings.signInTitle}</Text>
        <Text style={ui.muted}>{t.settings.signInHint}</Text>
        <AppButton
          disabled={busy}
          onPress={signIn}
          title={busy ? t.settings.walletWorking : t.settings.walletConnect}
        />
        {error ? <Text style={ui.danger}>{error}</Text> : null}
      </View>
    )
  }

  return (
    <View style={{ gap: 10 }}>
      <Text style={ui.h2}>{t.settings.walletTitle}</Text>
      {saved ? (
        <View style={box}>
          <Text style={ui.small}>{t.settings.walletSaved}</Text>
          <Text selectable style={[ui.h2, { color: colors.yellow }]}>
            {shortAddress(saved)}
          </Text>
          <SeekerBadge wallet={saved} />
        </View>
      ) : saved === null && !busy ? (
        <Text style={ui.danger}>{t.settings.walletSaveFailed}</Text>
      ) : null}
      <Text style={ui.muted}>{t.settings.signedInWallet}</Text>
      {/* local: end only this device's session (§7). */}
      <AppButton kind="secondary" onPress={() => void signOutAndForgetPush()} title={t.settings.signOut} />
      {error ? <Text style={ui.danger}>{error}</Text> : null}
    </View>
  )
}

const box = { backgroundColor: colors.navyDeep, borderRadius: 14, gap: 6, padding: 14 } as const
