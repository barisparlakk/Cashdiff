import { useRouter } from 'expo-router'
import { ComponentRef, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { ActivityIndicator, Pressable, ScrollView, Text, TextInput, View } from 'react-native'
import { AppButton } from '@/components/app-button'
import { AppIcon } from '@/components/app-icon'
import { Pill } from '@/components/pill'
import { SectionTitle } from '@/components/section-title'
import { t } from '@/constants/copy'
import { brandFont } from '@/constants/theme'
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
                style={({ pressed }) => ({ opacity: pressed ? 0.65 : 1 })}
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

          <AppButton
            icon="clipboard"
            kind="secondary"
            onPress={() => void pasteLink()}
            title={t.track.pasteClipboard}
          />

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

            <View style={{ gap: 6 }}>
              <Text style={ui.label}>{t.track.priceLabel}</Text>
              <View
                style={{
                  alignItems: 'center',
                  backgroundColor: colors.surfaceSubtle,
                  borderColor: colors.lineStrong,
                  borderRadius: 14,
                  borderWidth: 1,
                  flexDirection: 'row',
                  gap: 8,
                  paddingHorizontal: 14,
                  paddingVertical: 10,
                }}
              >
                <Text style={{ color: colors.muted, fontFamily: brandFont, fontSize: 24 }}>₺</Text>
                <TextInput
                  accessibilityLabel={t.track.priceLabel}
                  editable={!walletBusy}
                  keyboardType="decimal-pad"
                  onChangeText={setPrice}
                  placeholder={t.track.pricePlaceholder}
                  placeholderTextColor={colors.faint}
                  style={{
                    color: colors.text,
                    flex: 1,
                    fontFamily: brandFont,
                    fontSize: 26,
                    fontVariant: ['tabular-nums'],
                    paddingVertical: 2,
                  }}
                  value={price}
                />
              </View>
            </View>

            <View style={{ gap: 6 }}>
              <Text style={ui.label}>{t.track.orderLabel}</Text>
              <TextInput
                accessibilityLabel={t.track.orderLabel}
                autoCapitalize="characters"
                autoCorrect={false}
                editable={!walletBusy}
                onChangeText={setOrderRef}
                placeholder="CD-1042"
                placeholderTextColor={colors.faint}
                style={ui.input}
                value={orderRef}
              />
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
                    <Text style={[ui.segmentText, { fontSize: 13 }, chip.selected && ui.segmentTextSelected]}>
                      {chip.label}
                    </Text>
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
                        style={({ pressed }) => ({
                          backgroundColor: selected ? colors.accent : colors.surfaceSubtle,
                          borderRadius: 999,
                          justifyContent: 'center',
                          minHeight: 44,
                          opacity: pressed ? 0.8 : 1,
                          paddingHorizontal: 14,
                          paddingVertical: 6,
                        })}
                      >
                        <Text
                          style={{
                            color: selected ? colors.accentText : colors.text,
                            fontSize: 13,
                            fontWeight: selected ? '700' : '500',
                          }}
                        >
                          {label}
                        </Text>
                      </Pressable>
                    )
                  })}
                </View>
              ) : null}
            </View>

            <View
              style={{
                alignItems: 'center',
                backgroundColor: colors.surfaceRaised,
                borderRadius: 14,
                flexDirection: 'row',
                gap: 10,
                paddingHorizontal: 12,
                paddingVertical: 10,
              }}
            >
              <AppIcon color={colors.muted} name="lock" size={16} />
              <Text style={[ui.small, { flex: 1 }]}>{t.track.orderHint}</Text>
            </View>

            {formError ? (
              <View
                style={{
                  backgroundColor: colors.downSoft,
                  borderRadius: 12,
                  paddingHorizontal: 12,
                  paddingVertical: 10,
                }}
              >
                <Text style={ui.danger}>{formError}</Text>
              </View>
            ) : null}

            {!needsSignIn && !walletBusy ? (
              <AppButton
                disabled={sending}
                icon="shield"
                onPress={submit}
                title={sending ? t.track.submitting : t.track.submit}
              />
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
  const { colors } = useTheme()
  return (
    <View style={{ gap: 6 }}>
      <View style={{ flexDirection: 'row', gap: 6 }}>
        {[1, 2, 3].map((n) => (
          <View
            key={n}
            style={{
              backgroundColor: n <= active ? colors.accent : colors.surfaceRaised,
              borderRadius: 99,
              flex: 1,
              height: 4,
            }}
          />
        ))}
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        {t.track.steps.map((stepLabel, idx) => {
          const label = idx === 2 && lastLabel ? lastLabel : stepLabel
          const current = idx + 1 === active
          const done = idx + 1 < active
          return (
            <Text
              key={label}
              style={{
                color: current ? colors.text : done ? colors.muted : colors.faint,
                fontSize: 12,
                fontWeight: current ? '700' : '600',
              }}
            >
              {label}
            </Text>
          )
        })}
      </View>
    </View>
  )
}

function LinkFeedback({ link }: { link: ReturnType<typeof classifyLink> }) {
  const { colors, ui } = useTheme()
  switch (link.kind) {
    case 'no_link':
      return <Text style={ui.small}>{t.track.linkHint}</Text>
    case 'not_a_store':
      return (
        <View style={{ backgroundColor: colors.downSoft, borderRadius: 12, padding: 12 }}>
          <Text style={ui.danger}>{t.track.notAStore}</Text>
        </View>
      )
    case 'unsupported':
      return (
        <View style={{ backgroundColor: colors.downSoft, borderRadius: 12, padding: 12 }}>
          <Text style={ui.danger}>{t.track.unsupported.replace('{store}', link.storeName)}</Text>
        </View>
      )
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
  const { colors, ui } = useTheme()
  return (
    <View style={[ui.card, { gap: 10, padding: 14 }]}>
      <View style={ui.row}>
        <Text style={ui.small}>{t.track.summaryTitle}</Text>
        <Pressable
          accessibilityLabel={t.track.changeLink}
          accessibilityRole="button"
          onPress={onChangeLink}
          style={({ pressed }) => ({ opacity: pressed ? 0.65 : 1 })}
        >
          <Text style={ui.link}>{t.track.changeLink}</Text>
        </Pressable>
      </View>
      <View style={{ alignItems: 'center', flexDirection: 'row', gap: 12 }}>
        <View style={ui.iconTile}>
          <AppIcon color={colors.accentEmphasis} name={link.store === 'demo' ? 'store' : 'bag'} size={20} />
        </View>
        <View style={{ flex: 1, gap: 4 }}>
          <Text numberOfLines={2} style={ui.strong}>
            {summarizeProductUrl(link.url)}
          </Text>
          <View style={{ alignItems: 'center', flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            <Pill label={STORE_NAMES[link.store]} tone="up" />
            <Text style={ui.small}>{t.track.protectionWindow}</Text>
          </View>
        </View>
      </View>
      {isPrefilled ? <Pill label={t.track.prefilledBadge} tone="yellow" /> : null}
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

  const iconBadge = {
    alignItems: 'center' as const,
    borderRadius: 24,
    height: 72,
    justifyContent: 'center' as const,
    width: 72,
  }

  return (
    <ScrollView contentContainerStyle={ui.content}>
      <StepIndicator active={3} lastLabel={verifying ? t.track.statusStep : undefined} />

      <View style={[ui.card, { alignItems: 'center', gap: 12, paddingVertical: 28 }]}>
        {verifying ? (
          timedOut ? (
            <>
              <View style={[iconBadge, { backgroundColor: colors.accentSoft }]}>
                <AppIcon color={colors.accentEmphasis} name="clock" size={32} />
              </View>
              <Pill label={t.purchases.status.pending} tone="muted" />
              <Text style={[ui.h2, { textAlign: 'center' }]}>{t.track.stillPending}</Text>
              <Text style={[ui.muted, { textAlign: 'center' }]}>{t.track.stillPendingHint}</Text>
              <View style={{ gap: 10, marginTop: 8, width: '100%' }}>
                <AppButton onPress={checkAgain} title={t.track.checkAgain} />
              </View>
            </>
          ) : isError && !row ? (
            <>
              <View style={[iconBadge, { backgroundColor: colors.downSoft }]}>
                <AppIcon color={colors.down} name="alert" size={32} />
              </View>
              <Text style={[ui.danger, { textAlign: 'center' }]}>{t.track.statusFailed}</Text>
              <View style={{ marginTop: 8, width: '100%' }}>
                <AppButton kind="secondary" onPress={checkAgain} title={t.track.checkAgain} />
              </View>
            </>
          ) : (
            <>
              <View style={[iconBadge, { backgroundColor: colors.accentSoft }]}>
                <ActivityIndicator color={colors.accentEmphasis} size="large" />
              </View>
              <Pill label={t.purchases.status.pending} tone="muted" />
              <Text style={[ui.h2, { textAlign: 'center' }]}>{t.track.pending}</Text>
              <Text style={[ui.muted, { textAlign: 'center' }]}>{t.track.pendingHint}</Text>
              <View style={{ marginTop: 8, width: '100%' }}>
                <AppButton icon="clock" kind="secondary" onPress={refresh} title={t.track.refreshStatus} />
              </View>
            </>
          )
        ) : row.status === 'accepted' ? (
          <>
            <View style={[iconBadge, { backgroundColor: colors.upSoft }]}>
              <AppIcon color={colors.up} name="shield" size={34} />
            </View>
            <Pill label={t.track.accepted} tone="up" />
            {row.title ? <Text style={[ui.h2, { textAlign: 'center' }]}>{row.title}</Text> : null}
            <Text style={[ui.muted, { textAlign: 'center' }]}>{t.track.acceptedHint}</Text>
            <Text style={[ui.small, { textAlign: 'center' }]}>{t.promise.demoWindow}</Text>
            <Text style={[ui.small, { textAlign: 'center' }]}>{t.promise.network}</Text>
            {row.observed_price != null ? (
              <Text style={[ui.small, { textAlign: 'center' }]}>
                {t.track.observedPrice.replace('{price}', formatKurus(row.observed_price))}
              </Text>
            ) : null}
            <View style={{ gap: 10, marginTop: 8, width: '100%' }}>
              <AppButton onPress={onViewPurchases} title={t.track.viewPurchases} />
              {isDemoOrder ? (
                <AppButton
                  icon="tag"
                  kind="secondary"
                  onPress={() => setPreviewOpen(true)}
                  title={t.track.previewRefund}
                />
              ) : null}
              <AppButton kind="secondary" onPress={onAnother} title={t.track.another} />
            </View>
            {isDemoOrder && previewOpen ? (
              <PayoutCelebrationModal onDismiss={() => setPreviewOpen(false)} preview />
            ) : null}
          </>
        ) : (
          <>
            <View style={[iconBadge, { backgroundColor: colors.downSoft }]}>
              <AppIcon color={colors.down} name="xCircle" size={34} />
            </View>
            <Pill label={t.track.rejected} tone="down" />
            <Text style={[ui.h2, { textAlign: 'center' }]}>{t.track.reasons[row.reason ?? 'internal_error']}</Text>
            {row.observed_price != null ? (
              <Text style={[ui.muted, { textAlign: 'center' }]}>
                {t.track.observedPrice.replace('{price}', formatKurus(row.observed_price))}
              </Text>
            ) : null}
            <View style={{ marginTop: 8, width: '100%' }}>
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
      <View style={ui.card}>
        <Text style={ui.text}>{text}</Text>
      </View>
    </View>
  )
}
