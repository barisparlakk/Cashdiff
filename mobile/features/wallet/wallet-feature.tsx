// The payout wallet (docs/INTERFACES.md §15): MWA connect + Sign In With Solana in one wallet
// launch, then save the address on users.wallet_address with the user's own session.
//
// Before saving, the app checks the wallet's answer: the address matches the signing key, the
// signed text carries this sign-in's nonce, and the Ed25519 signature is valid. That proves
// ownership to the app only; the table still trusts the session (§15).
import {
  Address,
  getBase58Decoder,
  getPublicKeyFromAddress,
  getUtf8Decoder,
  SignatureBytes,
  verifySignature,
} from '@solana/kit'
import { useState } from 'react'
import { Text, View } from 'react-native'
import { AppButton } from '@/components/app-button'
import { useSeekerWallet } from '@/components/seeker-wallet-provider'
import { appStyles } from '@/constants/app-styles'
import { t } from '@/constants/copy'
import { SeekerBadge } from '@/features/genesis/seeker-badge'
import { useSavedWallet } from './use-saved-wallet'
import { checkSignInResult, newNonce, shortAddress, signInPayload, walletView } from './wallet-logic'

type Status = { kind: 'idle' } | { kind: 'working' } | { kind: 'saved' } | { kind: 'error'; message: string }

export function WalletFeature({ userId }: { userId: string | null }) {
  const { account, chain, identity, signIn } = useSeekerWallet()
  const { saved, save } = useSavedWallet(userId)
  const [status, setStatus] = useState<Status>({ kind: 'idle' })
  const view = walletView(userId ? saved : null, account?.address ?? null)

  async function signInAndSave() {
    if (!userId) return setStatus({ kind: 'error', message: t.settings.walletSignInFirst })
    setStatus({ kind: 'working' })
    const nonce = newNonce(crypto.getRandomValues(new Uint8Array(16)))
    let result
    try {
      result = await signIn(
        signInPayload({
          uri: identity.uri!,
          chainId: chain,
          statement: t.settings.walletStatement,
          nonce,
          now: new Date(),
        }),
      )
    } catch (e) {
      const text = e instanceof Error ? e.message : String(e)
      console.warn('wallet sign-in', text)
      const noWallet = /not ?found|no wallet|ActivityNotFound/i.test(text)
      return setStatus({ kind: 'error', message: noWallet ? t.settings.walletNoApp : t.settings.walletSignFailed })
    }

    const check = checkSignInResult(
      {
        address: result.address,
        publicKeyBase58: getBase58Decoder().decode(result.publicKey),
        signedMessage: getUtf8Decoder().decode(result.signedMessage),
      },
      nonce,
    )
    if (!check.ok || !(await signatureIsValid(result.address, result.signature, result.signedMessage))) {
      return setStatus({ kind: 'error', message: t.settings.walletBadSignature })
    }

    const error = await save(check.address)
    if (error) {
      setStatus({ kind: 'error', message: error === 'taken' ? t.settings.walletTaken : t.settings.walletSaveFailed })
    } else {
      setStatus({ kind: 'saved' })
    }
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
    <View style={appStyles.stack}>
      <Text style={appStyles.title}>{t.settings.walletTitle}</Text>
      <Text style={{ color: '#555555' }}>{t.settings.walletHint}</Text>

      {view.kind === 'saved' ? (
        <View style={[appStyles.card, { padding: 12 }]}>
          <Text>{t.settings.walletSaved}</Text>
          <Text selectable style={{ fontWeight: 'bold' }}>
            {shortAddress(view.address)}
          </Text>
          <SeekerBadge wallet={view.address} />
        </View>
      ) : null}

      {view.kind === 'different' ? (
        <View style={[appStyles.card, appStyles.stack, { padding: 12 }]}>
          <Text>{t.settings.walletDifferent}</Text>
          <Text>
            {t.settings.walletSaved} <Text style={{ fontWeight: 'bold' }}>{shortAddress(view.saved)}</Text>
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
          disabled={working || !userId}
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

      {!userId ? <Text style={{ color: '#555555' }}>{t.settings.walletSignInFirst}</Text> : null}
      {status.kind === 'saved' ? <Text style={appStyles.textSuccess}>{t.settings.walletJustSaved}</Text> : null}
      {status.kind === 'error' ? <Text style={appStyles.textDanger}>{status.message}</Text> : null}
    </View>
  )
}

/** Ed25519 check of the Sign In With Solana signature, with WebCrypto (react-native-quick-crypto). */
async function signatureIsValid(address: string, signature: Uint8Array, message: Uint8Array): Promise<boolean> {
  try {
    const key = await getPublicKeyFromAddress(address as Address)
    return await verifySignature(key, signature as SignatureBytes, message)
  } catch (e) {
    console.warn('verify signature', e instanceof Error ? e.message : String(e))
    return false
  }
}
