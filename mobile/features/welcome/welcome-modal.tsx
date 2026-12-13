// First-launch welcome: 3 short swipeable cards explaining price protection, USDC payouts, and devnet setup.
import { ComponentRef, useRef, useState } from 'react'
import {
  Linking,
  Modal,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Pressable,
  ScrollView,
  Text,
  useWindowDimensions,
  View,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { AppButton } from '@/components/app-button'
import { AppIcon, type AppIconName } from '@/components/app-icon'
import { NetworkTag, Wordmark } from '@/components/wordmark'
import { t } from '@/constants/copy'
import { useTheme } from '@/features/theme/theme-provider'
import { WALLET_STORE_URL } from '@/features/wallet/wallet-logic'
import { clampWelcomeStep } from './welcome-logic'

const CARD_ICONS: readonly AppIconName[] = ['tag', 'wallet', 'shield']

export function WelcomeModal({ onDismiss, visible }: { onDismiss: () => void; visible: boolean }) {
  const { colors, ui } = useTheme()
  const { width } = useWindowDimensions()
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null)
  const [step, setStep] = useState(0)

  if (!visible) return null

  const cards = t.welcome.cards
  const pageWidth = Math.max(width, 1)
  const isLast = step >= cards.length - 1

  function goToStep(next: number) {
    const clamped = clampWelcomeStep(next, cards.length)
    setStep(clamped)
    scrollRef.current?.scrollTo?.({ x: clamped * pageWidth, animated: true })
  }

  function handleNext() {
    if (isLast) {
      onDismiss()
    } else {
      goToStep(step + 1)
    }
  }

  function handleScrollEnd(event: NativeSyntheticEvent<NativeScrollEvent>) {
    const offsetX = event.nativeEvent.contentOffset.x
    setStep(clampWelcomeStep(offsetX / pageWidth, cards.length))
  }

  return (
    <Modal animationType="fade" onRequestClose={onDismiss} statusBarTranslucent visible={visible}>
      <SafeAreaView style={[ui.screen, { justifyContent: 'space-between' }]}>
        <View
          style={[
            ui.row,
            {
              paddingBottom: 8,
              paddingHorizontal: 20,
              paddingTop: 12,
            },
          ]}
        >
          <View style={{ alignItems: 'center', flexDirection: 'row', gap: 8 }}>
            <Wordmark size={20} />
            <NetworkTag label={t.brand.network} />
          </View>
          <Pressable
            accessibilityLabel={t.welcome.skip}
            accessibilityRole="button"
            hitSlop={10}
            onPress={onDismiss}
            style={({ pressed }) => ({
              justifyContent: 'center',
              minHeight: 44,
              opacity: pressed ? 0.65 : 1,
              paddingHorizontal: 8,
            })}
          >
            <Text style={ui.link}>{t.welcome.skip}</Text>
          </Pressable>
        </View>

        <ScrollView
          horizontal
          onMomentumScrollEnd={handleScrollEnd}
          pagingEnabled
          ref={scrollRef}
          showsHorizontalScrollIndicator={false}
          style={{ flexGrow: 1 }}
          testID="welcome-pager"
        >
          {cards.map((card, idx) => (
            <ScrollView
              contentContainerStyle={{
                flexGrow: 1,
                justifyContent: 'center',
                paddingHorizontal: 16,
                paddingVertical: 8,
              }}
              key={card.title}
              nestedScrollEnabled
              showsVerticalScrollIndicator={false}
              style={{ width: pageWidth }}
              testID={`welcome-page-${idx}`}
            >
              <View style={[ui.hero, { gap: 16, paddingVertical: 24 }]}>
                <View style={ui.row}>
                  <View
                    style={{
                      alignItems: 'center',
                      backgroundColor: colors.navy,
                      borderRadius: 28,
                      height: 56,
                      justifyContent: 'center',
                      width: 56,
                    }}
                  >
                    <AppIcon color={colors.yellow} name={CARD_ICONS[idx] ?? 'shield'} size={28} />
                  </View>
                  <Text style={ui.heroLabel}>
                    {t.welcome.stepOf.replace('{current}', String(idx + 1)).replace('{total}', String(cards.length))}
                  </Text>
                </View>

                <Text style={ui.heroTitle}>{card.title}</Text>
                <Text style={[ui.text, { color: colors.navy, lineHeight: 23 }]}>{card.body}</Text>
                {idx === 0 ? (
                  <Text style={[ui.text, { color: colors.navy, lineHeight: 23 }]}>{t.promise.network}</Text>
                ) : null}

                {idx === cards.length - 1 ? (
                  <Pressable
                    accessibilityLabel={t.welcome.getWallet}
                    accessibilityRole="link"
                    onPress={() => void Linking.openURL(WALLET_STORE_URL)}
                    style={({ pressed }) => ({
                      alignItems: 'center',
                      alignSelf: 'flex-start',
                      flexDirection: 'row',
                      gap: 6,
                      minHeight: 44,
                      opacity: pressed ? 0.65 : 1,
                      paddingVertical: 4,
                    })}
                  >
                    <Text
                      style={[
                        ui.link,
                        {
                          color: colors.navy,
                          textDecorationColor: colors.navy,
                          textDecorationLine: 'underline',
                          flexShrink: 1,
                        },
                      ]}
                    >
                      {t.welcome.getWallet}
                    </Text>
                    <AppIcon color={colors.navy} name="externalLink" size={14} />
                  </Pressable>
                ) : null}
              </View>
            </ScrollView>
          ))}
        </ScrollView>

        <View style={{ gap: 18, paddingBottom: 24, paddingHorizontal: 20, paddingTop: 8 }}>
          <View accessibilityRole="adjustable" style={{ flexDirection: 'row', gap: 8, justifyContent: 'center' }}>
            {cards.map((card, idx) => {
              const active = idx === step
              return (
                <View
                  key={card.title}
                  style={{
                    backgroundColor: active ? colors.accent : colors.lineStrong,
                    borderRadius: 99,
                    height: 8,
                    width: active ? 24 : 8,
                  }}
                />
              )
            })}
          </View>
          <AppButton onPress={handleNext} title={isLast ? t.welcome.start : t.welcome.next} />
        </View>
      </SafeAreaView>
    </Modal>
  )
}
