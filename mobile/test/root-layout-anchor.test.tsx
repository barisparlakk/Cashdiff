import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it, vi } from 'vitest'

// The real root layout, with the providers that need native modules stubbed out. Only its exported
// route settings are under test: expo-router's own testing library needs Jest globals, so the
// navigator itself can't be driven from vitest.
vi.mock('expo-router', () => ({ Stack: Object.assign(() => null, { Screen: () => null }), usePathname: () => '/' }))
vi.mock('expo-share-intent', () => ({
  ShareIntentProvider: ({ children }: { children: unknown }) => children,
  useShareIntentContext: () => ({ hasShareIntent: false }),
}))
vi.mock('expo-status-bar', () => ({ StatusBar: () => null }))
vi.mock('react-native-reanimated', () => ({}))
vi.mock('expo-system-ui', () => ({ setBackgroundColorAsync: vi.fn(async () => {}) }))
vi.mock('@/components/app-providers', () => ({ AppProviders: ({ children }: { children: unknown }) => children }))
vi.mock('@/features/push/push-feature', () => ({ PushRegistrar: () => null }))
vi.mock('@/features/refunds/payout-celebration', () => ({ PayoutCelebrationHost: () => null }))
vi.mock('@/features/track/share-intent-router', () => ({ ShareIntentRouter: () => null }))
vi.mock('@/features/welcome/welcome-provider', () => ({
  WelcomeProvider: ({ children }: { children: unknown }) => children,
}))

const { unstable_settings } = await import('@/app/_layout')

describe('root layout anchor', () => {
  it('anchors the root stack to the tabs, so a cold-start /track link has Purchases underneath it', () => {
    expect(unstable_settings).toEqual({ anchor: '(tabs)' })
  })

  it('names a route group that exists, and a track screen to land on top of it', () => {
    const app = (path: string) => fileURLToPath(new URL(`../app/${path}`, import.meta.url))
    expect(existsSync(app('(tabs)/_layout.tsx'))).toBe(true)
    expect(existsSync(app('(tabs)/index.tsx'))).toBe(true)
    expect(existsSync(app('track.tsx'))).toBe(true)
  })
})
