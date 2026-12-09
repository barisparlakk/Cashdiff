// Linking a payout wallet to an older email account (docs/INTERFACES.md §15). New accounts sign in
// with the wallet itself (wallet-sign-in.tsx), so this is only for sessions that began with an email
// code before the app went wallet-first. It saves users.wallet_address with the user's own session.
//
// The wallet's answer is checked in useWalletProof. That proves ownership to the app only; the
// table still trusts the session (§15).
import { useState } from 'react'
import { Text, View } from 'react-native'
import { AppButton } from '@/components/app-button'
import { useSeekerWallet } from '@/components/seeker-wallet-provider'
import { t } from '@/constants/copy'
import { colors, ui } from '@/constants/theme'
import { SeekerBadge } from '@/features/genesis/seeker-badge'
import { useSavedWallet } from './use-saved-wallet'
import { proofErrorText, useWalletProof } from './use-wallet-proof'
import { shortAddress, walletView } from './wallet-logic'

type Status = { kind: 'idle' } | { kind: 'working' } | { kind: 'saved' } | { kind: 'error'; message: string }

export function WalletFeature({ userId }: { userId: string }) {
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
  return (
    <View style={{ gap: 10 }}>
      <Text style={ui.h2}>{t.settings.walletTitle}</Text>
      <Text style={ui.muted}>{t.settings.walletHint}</Text>

      {view.kind === 'saved' ? (
        <View style={box}>
          <Text style={ui.small}>{t.settings.walletSaved}</Text>
          <Text selectable style={[ui.h2, { color: colors.yellow }]}>
            {shortAddress(view.address)}
          </Text>
          <SeekerBadge wallet={view.address} />
        </View>
      ) : null}

      {view.kind === 'different' ? (
        <View style={box}>
          <Text style={ui.text}>{t.settings.walletDifferent}</Text>
          <Text style={ui.muted}>
            {t.settings.walletSaved} <Text style={ui.strong}>{shortAddress(view.saved)}</Text>
          </Text>
          <SeekerBadge wallet={view.saved} />
          <AppButton
            disabled={working}
            onPress={() => switchTo(view.connected)}
            title={`${t.settings.walletSwitch} (${shortAddress(view.connected)})`}
          />
        </View>
      ) : null}

      {view.kind !== 'loading' ? (
        <AppButton
          disabled={working}
          kind={view.kind === 'none' ? 'primary' : 'secondary'}
          onPress={signInAndSave}
          title={
            working
              ? t.settings.walletWorking
              : view.kind === 'none'
                ? t.settings.walletConnect
                : t.settings.walletChange
          }
        />
      ) : null}

      {status.kind === 'saved' ? <Text style={ui.success}>{t.settings.walletJustSaved}</Text> : null}
      {status.kind === 'error' ? <Text style={ui.danger}>{status.message}</Text> : null}
    </View>
  )
}

const box = { backgroundColor: colors.navyDeep, borderRadius: 14, gap: 6, padding: 14 } as const
