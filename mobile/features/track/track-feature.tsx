import { useRouter } from 'expo-router'
import { ComponentRef, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { ActivityIndicator, Pressable, ScrollView, Text, TextInput, View } from 'react-native'
import { AppButton } from '@/components/app-button'
import { Pill } from '@/components/pill'
import { SectionTitle } from '@/components/section-title'
import { t } from '@/constants/copy'
import { fonts } from '@/constants/theme'
import { PayoutCelebrationModal } from '@/features/refunds/payout-celebration'
import { useTheme } from '@/features/theme/theme-provider'
import { createPolicy, CreateResult, purchasedAtFor } from '@/features/track/track-api'
import {
  classifyLink,
  formatKurus,
  parseLiraToKurus,
  priceInput,
  STORE_NAMES,
  summarizeProductUrl,
} from '@/features/track/track-url'
import { notifyTrackingStarted } from '@/features/track/tracking-notice'
import { useTrackRequest } from '@/features/track/use-track-request'
import { WalletAccount } from '@/features/wallet/wallet-sign-in'
import { readFromClipboard } from '@/utils/clipboard'
import { SUPABASE_ANON_KEY, SUPABASE_URL, useSession } from '@/utils/supabase'

/** Share to track (docs/INTERFACES.md §15): 3-step flow (Link → Details → Done). */
export function TrackFeature(props: TrackProps) {
  const session = useSession()
  const userId = session?.user.id ?? null
  const [owner, setOwner] = useState(userId)
  const [draft, setDraft] = useState(0)

  // Keep the guest's purchase through inline sign-in. Discard the form, including its
  // original deep-link values and any pending request, when its signed-in owner leaves.
  if (owner !== userId) {
    setOwner(userId)
    if (owner) setDraft(draft + 1)
  }

  return <TrackForm key={draft} session={session} {...(draft === 0 ? props : {})} />
}

type TrackProps = {
  sharedText?: string
  initialOrder?: string
  initialPriceKurus?: string
}

function TrackForm({
  sharedText,
  initialOrder,
  initialPriceKurus,
  session,
}: TrackProps & { session: ReturnType<typeof useSession> }) {
  const router = useRouter()
  const { colors, ui } = useTheme()
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null)
  const [linkText, setLinkText] = useState(sharedText ?? '')
  const [editingLink, setEditingLink] = useState(false)
  const [price, setPrice] = useState(() => priceInput(initialPriceKurus))
  const [orderRef, setOrderRef] = useState(initialOrder?.trim().slice(0, 64) ?? '')
  const [daysAgo, setDaysAgo] = useState(0)
  const [showEarlierDays, setShowEarlierDays] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [sending, setSending] = useState(false)
  // True while the inline wallet sign-in runs. The session can exist before the payout wallet is
  // saved, so the form stays locked (no edits, no Koru) until the sign-in finishes.
  const [walletBusy, setWalletBusy] = useState(false)
  // The request that was sent, with whether its store is the demo store. This is captured at send
  // time: the link field stays editable while the request is in flight, so the result screen must
  // not read the draft's current link.
  const [submitted, setSubmitted] = useState<{ requestId: string; isDemoOrder: boolean } | null>(null)
  const requestId = submitted?.requestId ?? null
  const link = useMemo(() => classifyLink(linkText), [linkText])
  const [detailsUrl, setDetailsUrl] = useState(link.kind === 'supported' ? link.url : null)
  const [isPrefilled, setPrefilled] = useState(() => Boolean(detailsUrl && (orderRef || price)))

  function resetDetails(url: string | null) {
    setDetailsUrl(url)
    setPrefilled(false)
    setPrice('')
    setOrderRef('')
    setDaysAgo(0)
    setShowEarlierDays(false)
  }

  function confirmLink(candidate: ReturnType<typeof classifyLink>) {
    if (candidate.kind !== 'supported') return
    if (candidate.url !== detailsUrl) resetDetails(candidate.url)
    setEditingLink(false)
  }

  const sendRequest = useCallback(
    async (accessToken: string) => {
      if (link.kind !== 'supported') return
      const kurus = parseLiraToKurus(price)
      if (kurus == null) return setFormError(t.track.badPrice)
      if (!orderRef.trim()) return setFormError(t.track.needOrder)
      setFormError(null)
      setSending(true)
      const isDemoOrder = link.store === 'demo'
      const result: CreateResult = await createPolicy(
        { supabaseUrl: SUPABASE_URL, anonKey: SUPABASE_ANON_KEY, accessToken },
        { productUrl: link.url, orderRef, priceKurus: kurus, purchasedAt: purchasedAtFor(daysAgo) },
      )
      setSending(false)
      if (result.ok) return setSubmitted({ requestId: result.requestId, isDemoOrder })
      // Our own earlier request for this order: show its status instead of an error.
      if (result.error === 'already_requested' && result.requestId) {
        return setSubmitted({ requestId: result.requestId, isDemoOrder })
      }
      setFormError(t.track.errors[result.error])
    },
    [daysAgo, link, orderRef, price],
  )

  // The wallet may finish saving after the user has edited or left this draft.
  const [attempt, setSignInAttempt] = useState<{ submit: typeof sendRequest } | null>(null)
  const signInAttempt = attempt?.submit === sendRequest ? attempt : null
  const needsSignIn = signInAttempt !== null
  const pendingSubmit = useRef<typeof signInAttempt>(null)
  useLayoutEffect(() => {
    pendingSubmit.current = signInAttempt
    return () => {
      pendingSubmit.current = null
    }
  }, [signInAttempt])

  // Resume only the form that requested sign-in, once its payout wallet is saved.
  function submitAfterSignIn(accessToken: string) {
    if (!signInAttempt || pendingSubmit.current !== signInAttempt) return
    pendingSubmit.current = null
    setSignInAttempt(null)
    void signInAttempt.submit(accessToken)
  }

  useEffect(() => {
    if (needsSignIn) scrollRef.current?.scrollToEnd?.({ animated: true })
  }, [needsSignIn])

  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) return <Notice text={t.track.notConfigured} />
  if (session === undefined) return <ActivityIndicator color={colors.accent} style={{ marginTop: 32 }} />

  if (requestId && session) {
    return (
      <RequestStatus
        accessToken={session.access_token}
        userId={session.user.id}
        onAnother={() => {
          setSubmitted(null)
          setFormError(null)
          setSignInAttempt(null)
          setLinkText('')
          setEditingLink(false)
          resetDetails(null)
        }}
        onViewPurchases={() => router.replace('/')}
        isDemoOrder={submitted?.isDemoOrder ?? false}
        requestId={requestId}
      />
    )
  }

  const onStep2 = link.kind === 'supported' && !editingLink
  const activeStep: 1 | 2 = onStep2 ? 2 : 1

  async function pasteLink() {
    const text = (await readFromClipboard()).trim()
    if (!text) return
    setLinkText(text)
    confirmLink(classifyLink(text))
    setFormError(null)
  }

  function submit() {
    if (link.kind !== 'supported') return
    const kurus = parseLiraToKurus(price)
    if (kurus == null) return setFormError(t.track.badPrice)
    if (!orderRef.trim()) return setFormError(t.track.needOrder)
    setFormError(null)
    if (!session) {
      setSignInAttempt({ submit: sendRequest })
      return
    }
    void sendRequest(session.access_token)
  }

  return (
    <ScrollView contentContainerStyle={ui.content} keyboardShouldPersistTaps="handled" ref={scrollRef}>
      <StepIndicator active={activeStep} />

      {!onStep2 ? (
        <View style={ui.card}>
          <View style={ui.row}>
            <SectionTitle>{t.track.stepLinkTitle}</SectionTitle>
            {linkText.length > 0 ? (
              <Pressable
                accessibilityLabel={t.track.clearLink}
                accessibilityRole="button"
                onPress={() => {
                  setLinkText('')
                  setFormError(null)
                }}
                style={({ pressed }) => ({
                  alignItems: 'flex-end',
                  justifyContent: 'center',
                  minHeight: 48,
                  minWidth: 48,
                  opacity: pressed ? 0.65 : 1,
                })}
              >
                <Text style={ui.link}>{t.track.clearLink}</Text>
              </Pressable>
            ) : null}
          </View>

          <TextInput
            accessibilityLabel={t.track.linkLabel}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="url"
            multiline
            editable={!walletBusy}
            onChangeText={(value) => {
              setLinkText(value)
              setEditingLink(true)
            }}
            placeholder="https://"
            placeholderTextColor={colors.faint}
            style={[ui.input, { minHeight: 72, textAlignVertical: 'top' }]}
            value={linkText}
          />

          <AppButton kind="secondary" onPress={() => void pasteLink()} title={t.track.pasteClipboard} />

          <LinkFeedback link={link} />

          {link.kind === 'supported' ? (
            <AppButton onPress={() => confirmLink(link)} title={t.track.detailsTitle} />
          ) : null}
        </View>
      ) : (
        <>
          <ProductSummaryCard
            isPrefilled={isPrefilled}
            link={link}
            onChangeLink={() => {
              if (walletBusy) return
              setEditingLink(true)
              setSignInAttempt(null)
              setFormError(null)
            }}
          />

          <View pointerEvents={walletBusy ? 'none' : 'auto'} style={ui.card}>
            <SectionTitle>{t.track.stepDetailsTitle}</SectionTitle>

            <View style={{ gap: 10 }}>
              <View style={ui.field}>
                <Text style={ui.small}>{t.track.priceLabel}</Text>
                <View style={{ alignItems: 'center', flexDirection: 'row', gap: 6 }}>
                  <Text style={[ui.fieldInput, { minHeight: 0 }]}>₺</Text>
                  <TextInput
                    accessibilityLabel={t.track.priceLabel}
                    editable={!walletBusy}
                    keyboardType="decimal-pad"
                    onChangeText={setPrice}
                    placeholder={t.track.pricePlaceholder}
                    placeholderTextColor={colors.faint}
                    style={[ui.fieldInput, { flex: 1 }]}
                    value={price}
                  />
                </View>
              </View>

              <View style={ui.field}>
                <Text style={ui.small}>{t.track.orderLabel}</Text>
                <TextInput
                  accessibilityLabel={t.track.orderLabel}
                  autoCapitalize="characters"
                  autoCorrect={false}
                  editable={!walletBusy}
                  onChangeText={setOrderRef}
                  placeholder="CD-1042"
                  placeholderTextColor={colors.faint}
                  style={ui.fieldInput}
                  value={orderRef}
                />
              </View>
              <Text style={ui.small}>{t.track.orderHint}</Text>
            </View>

            <View style={{ gap: 8 }}>
              <Text style={ui.label}>{t.track.dayLabel}</Text>
              <View accessibilityRole="radiogroup" style={ui.segmentTrack}>
                {[
                  {
                    label: t.track.days[0],
                    selected: !showEarlierDays && daysAgo === 0,
                    onPress: () => {
                      setDaysAgo(0)
                      setShowEarlierDays(false)
                    },
                  },
                  {
                    label: t.track.days[1],
                    selected: !showEarlierDays && daysAgo === 1,
                    onPress: () => {
                      setDaysAgo(1)
                      setShowEarlierDays(false)
                    },
                  },
                  {
                    label: t.track.dayEarlier,
                    selected: showEarlierDays || daysAgo >= 2,
                    onPress: () => {
                      setShowEarlierDays(true)
                      if (daysAgo < 2) setDaysAgo(2)
                    },
                  },
                ].map((chip) => (
                  <Pressable
                    accessibilityRole="radio"
                    accessibilityState={{ selected: chip.selected }}
                    key={chip.label}
                    onPress={chip.onPress}
                    style={({ pressed }) => [
                      ui.segment,
                      chip.selected && ui.segmentSelected,
                      pressed && { opacity: 0.8 },
                    ]}
                  >
                    <Text style={[ui.segmentText, chip.selected && ui.segmentTextSelected]}>{chip.label}</Text>
                  </Pressable>
                ))}
              </View>

              {showEarlierDays || daysAgo >= 2 ? (
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                  {t.track.days.slice(2).map((label, offset) => {
                    const dayIndex = offset + 2
                    const selected = daysAgo === dayIndex
                    return (
                      <Pressable
                        accessibilityRole="radio"
                        accessibilityState={{ selected }}
                        key={label}
                        onPress={() => setDaysAgo(dayIndex)}
                        style={({ pressed }) => [
                          ui.segment,
                          selected && ui.segmentSelected,
                          pressed && { opacity: 0.8 },
                        ]}
                      >
                        <Text style={[ui.segmentText, selected && ui.segmentTextSelected]}>{label}</Text>
                      </Pressable>
                    )
                  })}
                </View>
              ) : null}
            </View>

            {formError ? <Text style={ui.danger}>{formError}</Text> : null}

            <View style={{ gap: 4, marginTop: 12 }}>
              <Text style={ui.strong}>{t.track.protectionWindow}</Text>
              <Text style={ui.small}>{t.promise.network}</Text>
            </View>

            {!needsSignIn && !walletBusy ? (
              <AppButton disabled={sending} onPress={submit} title={sending ? t.track.submitting : t.track.submit} />
            ) : null}
          </View>

          {needsSignIn || walletBusy ? (
            <WalletAccount
              hint={t.track.signInHint}
              onBusyChange={setWalletBusy}
              onSignedIn={submitAfterSignIn}
              userId={null}
            />
          ) : null}
        </>
      )}
    </ScrollView>
  )
}

function StepIndicator({ active, lastLabel }: { active: 1 | 2 | 3; lastLabel?: string }) {
  const { colors, ui } = useTheme()
  return (
    <View style={{ gap: 6 }}>
      <View style={{ flexDirection: 'row', gap: 6 }}>
        {[1, 2, 3].map((n) => (
          <View key={n} style={{ backgroundColor: n <= active ? colors.accent : colors.line, flex: 1, height: 3 }} />
        ))}
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 4, justifyContent: 'space-between' }}>
        {t.track.steps.map((stepLabel, idx) => {
          const label = idx === 2 && lastLabel ? lastLabel : stepLabel
          const current = idx + 1 === active
          return (
            <Text key={label} style={[ui.small, current && { color: colors.text, fontFamily: fonts.semibold }]}>
              {label}
            </Text>
          )
        })}
      </View>
    </View>
  )
}

function LinkFeedback({ link }: { link: ReturnType<typeof classifyLink> }) {
  const { ui } = useTheme()
  switch (link.kind) {
    case 'no_link':
      return <Text style={ui.small}>{t.track.linkHint}</Text>
    case 'not_a_store':
      return <Text style={ui.danger}>{t.track.notAStore}</Text>
    case 'unsupported':
      return <Text style={ui.danger}>{t.track.unsupported.replace('{store}', link.storeName)}</Text>
    case 'supported':
      return null
  }
}

function ProductSummaryCard({
  isPrefilled,
  link,
  onChangeLink,
}: {
  isPrefilled: boolean
  link: Extract<ReturnType<typeof classifyLink>, { kind: 'supported' }>
  onChangeLink: () => void
}) {
  const { ui } = useTheme()
  return (
    <View style={[ui.list, { gap: 4, paddingBottom: 14 }]}>
      <View style={ui.row}>
        <Text style={ui.small}>{t.track.summaryTitle}</Text>
        <Pressable
          accessibilityLabel={t.track.changeLink}
          accessibilityRole="button"
          onPress={onChangeLink}
          style={({ pressed }) => ({
            alignItems: 'flex-end',
            justifyContent: 'center',
            minHeight: 48,
            minWidth: 48,
            opacity: pressed ? 0.65 : 1,
          })}
        >
          <Text style={ui.link}>{t.track.changeLink}</Text>
        </Pressable>
      </View>
      <Text numberOfLines={2} style={ui.h3}>
        {summarizeProductUrl(link.url)}
      </Text>
      <Text style={ui.muted}>{STORE_NAMES[link.store]}</Text>
      {isPrefilled ? <Text style={[ui.small, { marginTop: 8 }]}>{t.track.prefilledBadge}</Text> : null}
    </View>
  )
}

function RequestStatus({
  userId,
  requestId,
  accessToken,
  isDemoOrder,
  onAnother,
  onViewPurchases,
}: {
  userId: string
  requestId: string
  accessToken: string
  /** Only a demo-store order gets the "Örnek iadeyi gör" sample. */
  isDemoOrder: boolean
  onAnother: () => void
  onViewPurchases: () => void
}) {
  const { colors, ui } = useTheme()
  const { data: row, isError, timedOut, checkAgain, refresh } = useTrackRequest(userId, requestId, accessToken)
  const verifying = !row || row.status === 'pending'
  const [previewOpen, setPreviewOpen] = useState(false)

  // "Tracking started": once per accepted request, never for a pending or rejected one (#127).
  const noticed = useRef<string | null>(null)
  const accepted = row?.status === 'accepted'
  useEffect(() => {
    if (!accepted || noticed.current === requestId) return
    noticed.current = requestId
    void notifyTrackingStarted(row?.title ?? null)
  }, [accepted, requestId, row?.title])

  return (
    <ScrollView contentContainerStyle={ui.content}>
      <StepIndicator active={3} lastLabel={verifying ? t.track.statusStep : undefined} />

      <View style={[ui.card, { gap: 14 }]}>
        {verifying ? (
          timedOut ? (
            <>
              <Pill label={t.purchases.status.pending} tone="muted" />
              <Text style={ui.h1}>{t.track.stillPending}</Text>
              <Text style={ui.muted}>{t.track.stillPendingHint}</Text>
              <View style={{ marginTop: 8 }}>
                <AppButton onPress={checkAgain} title={t.track.checkAgain} />
              </View>
            </>
          ) : isError && !row ? (
            <>
              <Text style={ui.danger}>{t.track.statusFailed}</Text>
              <AppButton kind="secondary" onPress={checkAgain} title={t.track.checkAgain} />
            </>
          ) : (
            <>
              <View style={{ alignItems: 'flex-start' }}>
                <ActivityIndicator color={colors.accent} size="large" />
              </View>
              <Pill label={t.purchases.status.pending} tone="muted" />
              <Text style={ui.h1}>{t.track.pending}</Text>
              <Text style={ui.muted}>{t.track.pendingHint}</Text>
              <View style={{ marginTop: 8 }}>
                <AppButton kind="secondary" onPress={refresh} title={t.track.refreshStatus} />
              </View>
            </>
          )
        ) : row.status === 'accepted' ? (
          <>
            <Pill label={t.track.accepted} tone="up" />
            {row.title ? <Text style={ui.h1}>{row.title}</Text> : null}
            <Text style={ui.text}>{t.track.acceptedHint}</Text>
            <View style={ui.list}>
              <View style={[ui.rule, { gap: 4 }]}>
                <Text style={ui.small}>{t.promise.demoWindow}</Text>
                <Text style={ui.small}>{t.promise.network}</Text>
              </View>
              {row.observed_price != null ? (
                <View style={ui.rule}>
                  <Text style={ui.small}>
                    {t.track.observedPrice.replace('{price}', formatKurus(row.observed_price))}
                  </Text>
                </View>
              ) : null}
            </View>
            <View style={{ gap: 10, marginTop: 8 }}>
              <AppButton onPress={onViewPurchases} title={t.track.viewPurchases} />
              {isDemoOrder ? (
                <AppButton kind="secondary" onPress={() => setPreviewOpen(true)} title={t.track.previewRefund} />
              ) : null}
              <AppButton kind="secondary" onPress={onAnother} title={t.track.another} />
            </View>
            {isDemoOrder && previewOpen ? (
              <PayoutCelebrationModal onDismiss={() => setPreviewOpen(false)} preview />
            ) : null}
          </>
        ) : (
          <>
            <Pill label={t.track.rejected} tone="down" />
            <Text style={ui.h1}>{t.track.reasons[row.reason ?? 'internal_error']}</Text>
            {row.observed_price != null ? (
              <Text style={ui.muted}>{t.track.observedPrice.replace('{price}', formatKurus(row.observed_price))}</Text>
            ) : null}
            <View style={{ marginTop: 8 }}>
              <AppButton onPress={onAnother} title={t.track.another} />
            </View>
          </>
        )}
      </View>
    </ScrollView>
  )
}

function Notice({ text }: { text: string }) {
  const { ui } = useTheme()
  return (
    <View style={ui.content}>
      <Text style={ui.text}>{text}</Text>
    </View>
  )
}
