// Linking a payout wallet to an older email account (docs/INTERFACES.md §15). New accounts sign in
// with the wallet itself (wallet-sign-in.tsx), so this is only for sessions that began with an email
// code before the app went wallet-first. It saves users.wallet_address with the user's own session.
import { useState } from 'react'
import { Text, View } from 'react-native'
import { useSeekerWallet } from '@/components/seeker-wallet-provider'
import { t } from '@/constants/copy'
import { signOutAndForgetPush } from '@/features/push/push-feature'
import { ProfileCard, SettingsListCard, SettingsRow } from '@/features/settings/settings-list'
import { useTheme } from '@/features/theme/theme-provider'
import { useSavedWallet } from './use-saved-wallet'
import { proofErrorText, useWalletProof } from './use-wallet-proof'
import { shortAddress, walletView } from './wallet-logic'

type Status = { kind: 'idle' } | { kind: 'working' } | { kind: 'saved' } | { kind: 'error'; message: string }

export function WalletFeature({ email, userId }: { email?: string | null; userId: string }) {
  const { ui } = useTheme()
  const { account } = useSeekerWallet()
  const prove = useWalletProof()
  const { saved, save } = useSavedWallet(userId)
  const [status, setStatus] = useState<Status>({ kind: 'idle' })
  const view = walletView(saved, account?.address ?? null)

  async function signInAndSave() {
    setStatus({ kind: 'working' })
    const result = await prove()
    if (!result.ok) return setStatus({ kind: 'error', message: proofErrorText(result.error) })
    const error = await save(result.proof.address)
    setStatus(
      error
        ? { kind: 'error', message: error === 'taken' ? t.settings.walletTaken : t.settings.walletSaveFailed }
        : { kind: 'saved' },
    )
  }

  async function switchTo(address: string) {
    setStatus({ kind: 'working' })
    const error = await save(address)
    setStatus(
      error
        ? { kind: 'error', message: error === 'taken' ? t.settings.walletTaken : t.settings.walletSaveFailed }
        : { kind: 'saved' },
    )
  }

  const working = status.kind === 'working'
  const profileWallet = view.kind === 'saved' ? view.address : view.kind === 'different' ? view.saved : null

  return (
    <View style={{ gap: 12 }}>
      <ProfileCard subtitle={email ?? null} wallet={profileWallet} />

      <SettingsListCard>
        {view.kind === 'different' ? (
          <>
            <SettingsRow
              disabled={working}
              icon="wallet"
              label={`${t.settings.walletSwitch} (${shortAddress(view.connected)})`}
              onPress={() => void switchTo(view.connected)}
              subtitle={t.settings.walletDifferent}
              tone="accent"
            />
            <View style={ui.divider} />
          </>
        ) : null}

        {view.kind !== 'loading' ? (
          <>
            <SettingsRow
              disabled={working}
              icon="wallet"
              label={
                working
                  ? t.settings.walletWorking
                  : view.kind === 'none'
                    ? t.settings.walletConnect
                    : t.settings.walletChange
              }
              onPress={() => void signInAndSave()}
              subtitle={view.kind === 'none' ? t.settings.walletHint : undefined}
              tone={view.kind === 'none' ? 'accent' : undefined}
            />
            <View style={ui.divider} />
          </>
        ) : null}

        {/* local: end only this device's session, not the web's or the extension's (§7). */}
        <SettingsRow danger label={t.settings.signOut} onPress={() => void signOutAndForgetPush()} />
      </SettingsListCard>

      {status.kind === 'saved' ? <Text style={ui.success}>{t.settings.walletJustSaved}</Text> : null}
      {status.kind === 'error' ? <Text style={ui.danger}>{status.message}</Text> : null}
    </View>
  )
}
