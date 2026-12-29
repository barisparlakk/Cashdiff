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
import { NetworkTag, Wordmark } from '@/components/wordmark'
import { t } from '@/constants/copy'
import { useTheme } from '@/features/theme/theme-provider'
import { WALLET_STORE_URL } from '@/features/wallet/wallet-logic'
import { clampWelcomeStep } from './welcome-logic'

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
              paddingHorizontal: 24,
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
              minHeight: 48,
              minWidth: 48,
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
                paddingHorizontal: 24,
                paddingVertical: 8,
              }}
              key={card.title}
              nestedScrollEnabled
              showsVerticalScrollIndicator={false}
              style={{ width: pageWidth }}
              testID={`welcome-page-${idx}`}
            >
              <View style={{ gap: 18 }}>
                <Text style={ui.heroLabel}>
                  {t.welcome.stepOf.replace('{current}', String(idx + 1)).replace('{total}', String(cards.length))}
                </Text>
                <Text style={[ui.heroTitle, { fontSize: 40, letterSpacing: -1.6, lineHeight: 50 }]}>{card.title}</Text>
                <Text style={[ui.text, { color: colors.muted, fontSize: 17, lineHeight: 26 }]}>{card.body}</Text>
                {idx === 0 ? <Text style={ui.small}>{t.promise.network}</Text> : null}

                {idx === cards.length - 1 ? (
                  <Pressable
                    accessibilityLabel={t.welcome.getWallet}
                    accessibilityRole="link"
                    onPress={() => void Linking.openURL(WALLET_STORE_URL)}
                    style={({ pressed }) => ({
                      alignSelf: 'flex-start',
                      justifyContent: 'center',
                      minHeight: 48,
                      opacity: pressed ? 0.65 : 1,
                    })}
                  >
                    <Text style={ui.link}>{t.welcome.getWallet}</Text>
                  </Pressable>
                ) : null}
              </View>
            </ScrollView>
          ))}
        </ScrollView>

        <View style={{ gap: 18, paddingBottom: 24, paddingHorizontal: 24, paddingTop: 8 }}>
          <View accessibilityRole="adjustable" style={{ flexDirection: 'row', gap: 6 }}>
            {cards.map((card, idx) => (
              <View
                key={card.title}
                style={{
                  backgroundColor: idx === step ? colors.accent : colors.line,
                  flex: 1,
                  height: 3,
                }}
              />
            ))}
          </View>
          <AppButton onPress={handleNext} title={isLast ? t.welcome.start : t.welcome.next} />
        </View>
      </SafeAreaView>
    </Modal>
  )
}
