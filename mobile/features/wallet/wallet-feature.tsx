// Linking a payout wallet to an older email account (docs/INTERFACES.md §15). New accounts sign in
// with the wallet itself (wallet-sign-in.tsx), so this is only for sessions that began with an email
// code before the app went wallet-first. It saves users.wallet_address with the user's own session.
//
// The wallet's answer is checked in useWalletProof. That proves ownership to the app only; the
// table still trusts the session (§15).
import { useEffect, useRef, useState } from 'react'
import { Text, View } from 'react-native'
import { AppButton } from '@/components/app-button'
import { useSeekerWallet } from '@/components/seeker-wallet-provider'
import { t } from '@/constants/copy'
import { SeekerBadge } from '@/features/genesis/seeker-badge'
import { useTheme } from '@/features/theme/theme-provider'
import { copyToClipboard } from '@/utils/clipboard'
import { useSavedWallet } from './use-saved-wallet'
import { proofErrorText, useWalletProof } from './use-wallet-proof'
import { shortAddress, walletView } from './wallet-logic'

type Status = { kind: 'idle' } | { kind: 'working' } | { kind: 'saved' } | { kind: 'error'; message: string }

export function WalletFeature({ userId }: { userId: string }) {
  const { colors, ui } = useTheme()
  const { account } = useSeekerWallet()
  const prove = useWalletProof()
  const { saved, save } = useSavedWallet(userId)
  const [status, setStatus] = useState<Status>({ kind: 'idle' })
  const [copied, setCopied] = useState(false)
  const copyTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const view = walletView(saved, account?.address ?? null)

  useEffect(() => {
    return () => {
      if (copyTimer.current) clearTimeout(copyTimer.current)
    }
  }, [])

  function handleCopy(address: string) {
    if (!copyToClipboard(address)) return
    setCopied(true)
    if (copyTimer.current) clearTimeout(copyTimer.current)
    copyTimer.current = setTimeout(() => setCopied(false), 2_000)
  }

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
  const boxStyle = {
    backgroundColor: colors.surfaceSubtle,
    borderColor: colors.line,
    borderRadius: 14,
    borderWidth: 1,
    gap: 8,
    padding: 14,
  } as const

  return (
    <View style={{ gap: 10 }}>
      <Text style={ui.h2}>{t.settings.walletTitle}</Text>
      <Text style={ui.muted}>{t.settings.walletHint}</Text>

      {view.kind === 'saved' ? (
        <View style={boxStyle}>
          <Text style={ui.small}>{t.settings.walletSaved}</Text>
          <View style={ui.row}>
            <Text selectable style={[ui.h2, { color: colors.accentEmphasis }]}>
              {shortAddress(view.address)}
            </Text>
            <AppButton
              compact
              kind="secondary"
              onPress={() => handleCopy(view.address)}
              title={copied ? t.settings.copiedAddress : t.settings.copyAddress}
            />
          </View>
          <SeekerBadge wallet={view.address} />
        </View>
      ) : null}

      {view.kind === 'different' ? (
        <View style={boxStyle}>
          <Text style={ui.text}>{t.settings.walletDifferent}</Text>
          <Text style={ui.muted}>
            {t.settings.walletSaved} <Text style={ui.strong}>{shortAddress(view.saved)}</Text>
          </Text>
          <SeekerBadge wallet={view.saved} />
          <AppButton
            compact
            kind="secondary"
            onPress={() => handleCopy(view.saved)}
            title={copied ? t.settings.copiedAddress : t.settings.copyAddress}
          />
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
