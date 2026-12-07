// Sign in with an email one-time code (docs/INTERFACES.md §7, the same as the extension and web).
// Step 1 sends the code, step 2 checks it. The session lands in AsyncStorage via utils/supabase.
import { useState } from 'react'
import { Text, TextInput, View } from 'react-native'
import { AppButton } from '@/components/app-button'
import { appStyles } from '@/constants/app-styles'
import { t } from '@/constants/copy'
import { supabase } from '@/utils/supabase'
import { isEmail, normalizeCode, verifyErrorKind } from './wallet-logic'

export function EmailSignIn() {
  const [email, setEmail] = useState('')
  const [sentTo, setSentTo] = useState<string | null>(null)
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function sendCode() {
    const address = email.trim().toLowerCase()
    if (!isEmail(address)) return setError(t.settings.badEmail)
    if (!supabase) return setError(t.settings.notConfigured)
    setBusy(true)
    setError(null)
    const { error } = await supabase.auth.signInWithOtp({ email: address, options: { shouldCreateUser: true } })
    setBusy(false)
    if (error) {
      console.warn('send code', error.message)
      return setError(t.settings.sendFailed)
    }
    setSentTo(address)
    setCode('')
  }

  async function verify() {
    const token = normalizeCode(code)
    if (!token) return setError(t.settings.badCode)
    if (!supabase || !sentTo) return
    setBusy(true)
    setError(null)
    const { error } = await supabase.auth.verifyOtp({ email: sentTo, token, type: 'email' })
    setBusy(false)
    // On success useSession() picks up the new session and Settings moves on by itself.
    const kind = verifyErrorKind(error)
    if (kind) setError(kind === 'wrong_code' ? t.settings.wrongCode : t.settings.sendFailed)
  }

  return (
    <View style={appStyles.stack}>
      <Text style={appStyles.title}>{t.settings.signInTitle}</Text>
      {sentTo === null ? (
        <>
          <Text style={{ color: '#555555' }}>{t.settings.signInHint}</Text>
          <Text>{t.settings.emailLabel}</Text>
          <TextInput
            accessibilityLabel={t.settings.emailLabel}
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
            onChangeText={setEmail}
            onSubmitEditing={sendCode}
            placeholder={t.settings.emailPlaceholder}
            style={inputStyle}
            value={email}
          />
          <AppButton disabled={busy} onPress={sendCode} title={busy ? t.settings.sending : t.settings.sendCode} />
        </>
      ) : (
        <>
          <Text style={{ color: '#555555' }}>{t.settings.codeSent.replace('{email}', sentTo)}</Text>
          <Text>{t.settings.codeLabel}</Text>
          <TextInput
            accessibilityLabel={t.settings.codeLabel}
            autoComplete="one-time-code"
            keyboardType="number-pad"
            maxLength={12}
            onChangeText={setCode}
            onSubmitEditing={verify}
            style={inputStyle}
            value={code}
          />
          <AppButton disabled={busy} onPress={verify} title={busy ? t.settings.verifying : t.settings.verify} />
          <AppButton
            disabled={busy}
            kind="secondary"
            onPress={() => {
              setSentTo(null)
              setError(null)
            }}
            title={t.settings.otherEmail}
          />
        </>
      )}
      {error ? <Text style={appStyles.textDanger}>{error}</Text> : null}
    </View>
  )
}

export const inputStyle = {
  borderColor: '#d1d1d1',
  borderRadius: 6,
  borderWidth: 1,
  fontSize: 16,
  paddingHorizontal: 12,
  paddingVertical: 10,
} as const
