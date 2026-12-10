import { act, render, waitFor } from '@testing-library/react-native'
import { AppState, type AppStateStatus } from 'react-native'
import { expect, it, vi } from 'vitest'
import { PushRegistrar } from './push-feature'

const push = vi.hoisted(() => ({
  permission: vi.fn<() => Promise<{ status: string; canAskAgain: boolean }>>(),
  request: vi.fn(),
  getToken: vi.fn(async () => ({ data: 'ExpoPushToken[test]' })),
  save: vi.fn(async () => true),
}))

vi.mock('expo-constants', () => ({ default: { easConfig: { projectId: 'test-project' } } }))
vi.mock('expo-router', () => ({ useRouter: () => ({ navigate: vi.fn() }) }))
vi.mock('expo-notifications', () => ({
  AndroidImportance: { HIGH: 4 },
  getPermissionsAsync: push.permission,
  requestPermissionsAsync: push.request,
  getExpoPushTokenAsync: push.getToken,
  setNotificationChannelAsync: vi.fn(async () => {}),
  setNotificationHandler: vi.fn(),
  useLastNotificationResponse: () => null,
}))
vi.mock('@/utils/supabase', () => ({
  supabase: {},
  useSession: () => ({ user: { id: 'user-1' } }),
}))
vi.mock('./push-api', () => ({ saveToken: push.save, signOutAndForget: vi.fn() }))

it('registers for payouts when the shopper enables notifications in Android Settings', async () => {
  let onAppState: ((state: AppStateStatus) => void) | undefined
  const subscribe = vi.spyOn(AppState, 'addEventListener').mockImplementation((_type, listener) => {
    onAppState = listener
    return { remove: vi.fn() }
  })

  try {
    push.permission.mockResolvedValue({ status: 'denied', canAskAgain: false })
    const screen = await render(<PushRegistrar />)
    expect(push.save).not.toHaveBeenCalled()

    push.permission.mockResolvedValue({ status: 'granted', canAskAgain: true })
    await act(() => onAppState?.('active'))
    await waitFor(() => expect(push.save).toHaveBeenCalledWith({}, expect.anything(), 'ExpoPushToken[test]'))
    expect(push.request).not.toHaveBeenCalled()

    await act(() => onAppState?.('active'))
    expect(push.getToken).toHaveBeenCalledTimes(1)
    await screen.unmount()
  } finally {
    subscribe.mockRestore()
  }
})
