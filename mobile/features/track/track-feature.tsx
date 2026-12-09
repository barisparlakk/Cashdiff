import { useRouter } from 'expo-router'
import { useEffect, useMemo, useRef, useState } from 'react'
import { ActivityIndicator, Button, Pressable, ScrollView, Text, TextInput, View } from 'react-native'
import { appStyles } from '@/constants/app-styles'
import { t } from '@/constants/copy'
import { createPolicy, CreateResult, purchasedAtFor } from '@/features/track/track-api'
import { classifyLink, formatKurus, parseLiraToKurus, priceInput, STORE_NAMES } from '@/features/track/track-url'
import { notifyTrackingStarted } from '@/features/track/tracking-notice'
import { useTrackRequest } from '@/features/track/use-track-request'
import { SUPABASE_ANON_KEY, SUPABASE_URL, useSession } from '@/utils/supabase'

const muted = { color: '#555555' }
const input = { borderColor: '#d1d1d1', borderRadius: 4, borderWidth: 1, fontSize: 16, padding: 10 }

/** Share to track (docs/INTERFACES.md §15): a shared product link → create-policy → live status. */
export function TrackFeature({
  sharedText,
  initialOrder,
  initialPriceKurus,
}: {
  sharedText?: string
  /** From the demo store's order page deep link, so the buyer types nothing (#127). */
  initialOrder?: string
  initialPriceKurus?: string
}) {
  const router = useRouter()
  const session = useSession()
  const [linkText, setLinkText] = useState(sharedText ?? '')
  const [price, setPrice] = useState(() => priceInput(initialPriceKurus))
  const [orderRef, setOrderRef] = useState(initialOrder?.trim().slice(0, 64) ?? '')
  const [daysAgo, setDaysAgo] = useState(0)
  const [formError, setFormError] = useState<string | null>(null)
  const [sending, setSending] = useState(false)
  const [requestId, setRequestId] = useState<string | null>(null)
  const link = useMemo(() => classifyLink(linkText), [linkText])

  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) return <Notice text={t.track.notConfigured} />
  if (session === undefined) return <ActivityIndicator style={{ marginTop: 32 }} />
  if (!session) {
    return (
      <View style={[appStyles.card, appStyles.stack, { padding: 16, margin: 8 }]}>
        <Text>{t.track.signInFirst}</Text>
        <Button title={t.track.openSettings} onPress={() => router.replace('/settings')} />
      </View>
    )
  }

  if (requestId) {
    return (
      <RequestStatus
        requestId={requestId}
        accessToken={session.access_token}
        onAnother={() => {
          setRequestId(null)
          setLinkText('')
          setPrice('')
          setOrderRef('')
          setDaysAgo(0)
        }}
      />
    )
  }

  async function submit() {
    if (link.kind !== 'supported' || !session) return
    const kurus = parseLiraToKurus(price)
    if (kurus == null) return setFormError(t.track.badPrice)
    if (!orderRef.trim()) return setFormError(t.track.needOrder)
    setFormError(null)
    setSending(true)
    const result: CreateResult = await createPolicy(
      { supabaseUrl: SUPABASE_URL, anonKey: SUPABASE_ANON_KEY, accessToken: session.access_token },
      { productUrl: link.url, orderRef, priceKurus: kurus, purchasedAt: purchasedAtFor(daysAgo) },
    )
    setSending(false)
    if (result.ok) return setRequestId(result.requestId)
    // Our own earlier request for this order: show its status instead of an error.
    if (result.error === 'already_requested' && result.requestId) return setRequestId(result.requestId)
    setFormError(t.track.errors[result.error])
  }

  return (
    <ScrollView contentContainerStyle={[appStyles.stack, { padding: 16, gap: 12 }]} keyboardShouldPersistTaps="handled">
      <Text style={{ fontWeight: '600' }}>{t.track.linkLabel}</Text>
      <TextInput
        accessibilityLabel={t.track.linkLabel}
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="url"
        onChangeText={setLinkText}
        placeholder="https://"
        style={input}
        value={linkText}
      />
      <LinkVerdict link={link} />

      {link.kind === 'supported' ? (
        <>
          <Text style={{ fontWeight: '600' }}>{t.track.priceLabel}</Text>
          <TextInput
            accessibilityLabel={t.track.priceLabel}
            keyboardType="decimal-pad"
            onChangeText={setPrice}
            placeholder={t.track.pricePlaceholder}
            style={input}
            value={price}
          />
          <Text style={{ fontWeight: '600' }}>{t.track.orderLabel}</Text>
          <TextInput
            accessibilityLabel={t.track.orderLabel}
            autoCapitalize="characters"
            autoCorrect={false}
            onChangeText={setOrderRef}
            style={input}
            value={orderRef}
          />
          <Text style={muted}>{t.track.orderHint}</Text>
          <Text style={{ fontWeight: '600' }}>{t.track.dayLabel}</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {t.track.days.map((label, i) => (
              <Pressable
                accessibilityRole="radio"
                accessibilityState={{ selected: daysAgo === i }}
                key={label}
                onPress={() => setDaysAgo(i)}
                style={{
                  borderColor: daysAgo === i ? '#1b6b30' : '#d1d1d1',
                  borderRadius: 16,
                  borderWidth: 1,
                  paddingHorizontal: 12,
                  paddingVertical: 6,
                }}
              >
                <Text style={{ color: daysAgo === i ? '#1b6b30' : '#333333' }}>{label}</Text>
              </Pressable>
            ))}
          </View>
          {formError ? <Text style={appStyles.textDanger}>{formError}</Text> : null}
          <Button
            disabled={sending}
            onPress={() => void submit()}
            title={sending ? t.track.submitting : t.track.submit}
          />
        </>
      ) : null}
    </ScrollView>
  )
}

function LinkVerdict({ link }: { link: ReturnType<typeof classifyLink> }) {
  switch (link.kind) {
    case 'no_link':
      return <Text style={muted}>{t.track.linkHint}</Text>
    case 'not_a_store':
      return <Text style={appStyles.textDanger}>{t.track.notAStore}</Text>
    case 'unsupported':
      return <Text style={appStyles.textDanger}>{t.track.unsupported.replace('{store}', link.storeName)}</Text>
    case 'supported':
      return <Text style={appStyles.textSuccess}>{STORE_NAMES[link.store]}</Text>
  }
}

function RequestStatus({
  requestId,
  accessToken,
  onAnother,
}: {
  requestId: string
  accessToken: string
  onAnother: () => void
}) {
  const { data: row, isError, timedOut, checkAgain } = useTrackRequest(requestId, accessToken)
  const card = [appStyles.card, appStyles.stack, { padding: 16, margin: 8 }]

  // "Tracking started": once per accepted request, never for a pending or rejected one (#127).
  const noticed = useRef<string | null>(null)
  const accepted = row?.status === 'accepted'
  useEffect(() => {
    if (!accepted || noticed.current === requestId) return
    noticed.current = requestId
    void notifyTrackingStarted(row?.title ?? null)
  }, [accepted, requestId, row?.title])

  if (!row || row.status === 'pending') {
    return (
      <View style={card}>
        {timedOut ? (
          <>
            <Text style={{ fontWeight: '600' }}>{t.track.stillPending}</Text>
            <Text style={muted}>{t.track.stillPendingHint}</Text>
            <Button title={t.track.checkAgain} onPress={checkAgain} />
          </>
        ) : isError && !row ? (
          <Text style={appStyles.textDanger}>{t.track.statusFailed}</Text>
        ) : (
          <>
            <ActivityIndicator />
            <Text style={{ fontWeight: '600' }}>{t.track.pending}</Text>
            <Text style={muted}>{t.track.pendingHint}</Text>
          </>
        )}
      </View>
    )
  }
  return (
    <View style={card}>
      {row.status === 'accepted' ? (
        <>
          <Text style={[appStyles.title, appStyles.textSuccess]}>{t.track.accepted}</Text>
          {row.observed_price != null ? (
            <Text>{t.track.acceptedHint.replace('{price}', formatKurus(row.observed_price))}</Text>
          ) : null}
        </>
      ) : (
        <>
          <Text style={[appStyles.title, appStyles.textDanger]}>{t.track.rejected}</Text>
          <Text>{t.track.reasons[row.reason ?? 'internal_error']}</Text>
        </>
      )}
      <Button title={t.track.another} onPress={onAnother} />
    </View>
  )
}

function Notice({ text }: { text: string }) {
  return (
    <View style={[appStyles.card, { padding: 16, margin: 8 }]}>
      <Text>{text}</Text>
    </View>
  )
}
