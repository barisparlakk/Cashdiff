import { useRouter } from 'expo-router'
import { useEffect, useMemo, useRef, useState } from 'react'
import { ActivityIndicator, Pressable, ScrollView, Text, TextInput, View } from 'react-native'
import { AppButton } from '@/components/app-button'
import { Pill } from '@/components/pill'
import { t } from '@/constants/copy'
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
import { SUPABASE_ANON_KEY, SUPABASE_URL, useSession } from '@/utils/supabase'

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
  const { colors, ui } = useTheme()
  const session = useSession()
  const [linkText, setLinkText] = useState(sharedText ?? '')
  const [price, setPrice] = useState(() => priceInput(initialPriceKurus))
  const [orderRef, setOrderRef] = useState(initialOrder?.trim().slice(0, 64) ?? '')
  const [daysAgo, setDaysAgo] = useState(0)
  const [formError, setFormError] = useState<string | null>(null)
  const [sending, setSending] = useState(false)
  const [requestId, setRequestId] = useState<string | null>(null)
  const link = useMemo(() => classifyLink(linkText), [linkText])
  const isPrefilled = Boolean(initialOrder || priceInput(initialPriceKurus))

  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) return <Notice text={t.track.notConfigured} />
  if (session === undefined) return <ActivityIndicator color={colors.accent} style={{ marginTop: 32 }} />
  if (!session) {
    return (
      <View style={ui.content}>
        <View style={ui.card}>
          <Text style={ui.h2}>{t.track.title}</Text>
          <Text style={ui.muted}>{t.track.signInFirst}</Text>
          <AppButton onPress={() => router.replace('/settings')} title={t.track.openSettings} />
        </View>
      </View>
    )
  }

  if (requestId) {
    return (
      <RequestStatus
        accessToken={session.access_token}
        onAnother={() => {
          setRequestId(null)
          setFormError(null)
          setLinkText('')
          setPrice('')
          setOrderRef('')
          setDaysAgo(0)
        }}
        onEdit={() => {
          setRequestId(null)
          setFormError(null)
        }}
        onViewPurchases={() => router.replace('/')}
        requestId={requestId}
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
    <ScrollView contentContainerStyle={ui.content} keyboardShouldPersistTaps="handled">
      <View style={ui.card}>
        <View style={ui.row}>
          <Text style={ui.label}>{t.track.linkLabel}</Text>
          {linkText.length > 0 ? (
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                setLinkText('')
                setFormError(null)
              }}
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
          onChangeText={setLinkText}
          placeholder="https://"
          placeholderTextColor={colors.faint}
          style={ui.input}
          value={linkText}
        />
        <LinkSummary isPrefilled={isPrefilled} link={link} />
      </View>

      {link.kind === 'supported' ? (
        <View style={ui.card}>
          <View style={{ gap: 2 }}>
            <Text style={ui.h3}>{t.track.detailsTitle}</Text>
            <Text style={ui.small}>{t.track.detailsHint}</Text>
          </View>

          <View style={{ gap: 6 }}>
            <Text style={ui.label}>{t.track.priceLabel}</Text>
            <TextInput
              accessibilityLabel={t.track.priceLabel}
              keyboardType="decimal-pad"
              onChangeText={setPrice}
              placeholder={t.track.pricePlaceholder}
              placeholderTextColor={colors.faint}
              style={ui.input}
              value={price}
            />
          </View>

          <View style={{ gap: 6 }}>
            <Text style={ui.label}>{t.track.orderLabel}</Text>
            <TextInput
              accessibilityLabel={t.track.orderLabel}
              autoCapitalize="characters"
              autoCorrect={false}
              onChangeText={setOrderRef}
              placeholder="CD-1042"
              placeholderTextColor={colors.faint}
              style={ui.input}
              value={orderRef}
            />
            <Text style={ui.small}>{t.track.orderHint}</Text>
          </View>

          <View style={{ gap: 8 }}>
            <Text style={ui.label}>{t.track.dayLabel}</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {t.track.days.map((label, i) => {
                const selected = daysAgo === i
                return (
                  <Pressable
                    accessibilityRole="radio"
                    accessibilityState={{ selected }}
                    key={label}
                    onPress={() => setDaysAgo(i)}
                    style={{
                      backgroundColor: selected ? colors.accent : colors.surfaceSubtle,
                      borderColor: selected ? colors.accent : colors.lineStrong,
                      borderRadius: 999,
                      borderWidth: 1,
                      paddingHorizontal: 12,
                      paddingVertical: 7,
                    }}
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

          <AppButton
            disabled={sending}
            onPress={() => void submit()}
            title={sending ? t.track.submitting : t.track.submit}
          />
        </View>
      ) : null}
    </ScrollView>
  )
}

function LinkSummary({ isPrefilled, link }: { isPrefilled: boolean; link: ReturnType<typeof classifyLink> }) {
  const { colors, ui } = useTheme()
  switch (link.kind) {
    case 'no_link':
      return <Text style={ui.muted}>{t.track.linkHint}</Text>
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
      return (
        <View
          style={{
            backgroundColor: colors.surfaceSubtle,
            borderColor: colors.line,
            borderRadius: 14,
            borderWidth: 1,
            gap: 8,
            padding: 12,
          }}
        >
          <View style={ui.row}>
            <Text style={ui.small}>{t.track.summaryTitle}</Text>
            <Pill label={STORE_NAMES[link.store]} tone="up" />
          </View>
          <Text numberOfLines={2} style={ui.strong}>
            {summarizeProductUrl(link.url)}
          </Text>
          <View style={{ alignItems: 'center', flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            <Text style={ui.small}>{t.track.protectionWindow}</Text>
            {isPrefilled ? <Pill label={t.track.prefilledBadge} tone="yellow" /> : null}
          </View>
        </View>
      )
  }
}

function RequestStatus({
  requestId,
  accessToken,
  onAnother,
  onEdit,
  onViewPurchases,
}: {
  requestId: string
  accessToken: string
  onAnother: () => void
  onEdit: () => void
  onViewPurchases: () => void
}) {
  const { colors, ui } = useTheme()
  const { data: row, isError, timedOut, checkAgain } = useTrackRequest(requestId, accessToken)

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
      <View style={ui.content}>
        <View style={ui.card}>
          {timedOut ? (
            <>
              <Pill label={t.purchases.status.pending} tone="muted" />
              <Text style={ui.h2}>{t.track.stillPending}</Text>
              <Text style={ui.muted}>{t.track.stillPendingHint}</Text>
              <AppButton onPress={checkAgain} title={t.track.checkAgain} />
              <AppButton kind="secondary" onPress={onViewPurchases} title={t.track.viewPurchases} />
            </>
          ) : isError && !row ? (
            <>
              <Text style={ui.danger}>{t.track.statusFailed}</Text>
              <AppButton kind="secondary" onPress={checkAgain} title={t.track.checkAgain} />
            </>
          ) : (
            <>
              <View style={{ alignItems: 'center', flexDirection: 'row', gap: 10 }}>
                <ActivityIndicator color={colors.accent} />
                <Pill label={t.purchases.status.pending} tone="muted" />
              </View>
              <Text style={ui.h2}>{t.track.pending}</Text>
              <Text style={ui.muted}>{t.track.pendingHint}</Text>
              <Text style={ui.small}>{t.track.pendingStayHint}</Text>
            </>
          )}
        </View>
      </View>
    )
  }

  return (
    <View style={ui.content}>
      <View style={ui.card}>
        {row.status === 'accepted' ? (
          <>
            <Pill label={t.track.accepted} tone="up" />
            {row.title ? <Text style={ui.h2}>{row.title}</Text> : null}
            {row.observed_price != null ? (
              <Text style={ui.text}>{t.track.acceptedHint.replace('{price}', formatKurus(row.observed_price))}</Text>
            ) : null}
            <AppButton onPress={onViewPurchases} title={t.track.viewPurchases} />
            <AppButton kind="secondary" onPress={onAnother} title={t.track.another} />
          </>
        ) : (
          <>
            <Pill label={t.track.rejected} tone="down" />
            <Text style={ui.h2}>{t.track.reasons[row.reason ?? 'internal_error']}</Text>
            {row.observed_price != null ? (
              <Text style={ui.muted}>{t.track.observedPrice.replace('{price}', formatKurus(row.observed_price))}</Text>
            ) : null}
            <AppButton onPress={onEdit} title={t.track.editDetails} />
            <AppButton kind="secondary" onPress={onAnother} title={t.track.another} />
          </>
        )}
      </View>
    </View>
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
