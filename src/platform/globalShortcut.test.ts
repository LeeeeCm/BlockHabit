import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  QUICK_CHECKIN_SHORTCUT,
  registerQuickCheckIn,
  unregisterQuickCheckIn
} from './globalShortcut'

const plugin = vi.hoisted(() => ({
  register: vi.fn(async () => undefined),
  unregister: vi.fn(async () => undefined),
  isRegistered: vi.fn(async () => false)
}))

vi.mock('@tauri-apps/plugin-global-shortcut', () => plugin)

afterEach(() => {
  vi.clearAllMocks()
  delete (window as unknown as Record<string, unknown>).__TAURI_INTERNALS__
})

describe('globalShortcut（D-20261124-086）', () => {
  it('非 Tauri 环境直接降级，不调用插件', async () => {
    expect(await registerQuickCheckIn(vi.fn())).toBe(false)
    expect(plugin.register).not.toHaveBeenCalled()
  })

  it('已注册时先注销再注册，并转发回调', async () => {
    ;(window as unknown as Record<string, unknown>).__TAURI_INTERNALS__ = {}
    plugin.isRegistered.mockResolvedValueOnce(true)
    const handler = vi.fn()
    expect(await registerQuickCheckIn(handler)).toBe(true)
    expect(plugin.unregister).toHaveBeenCalledWith(QUICK_CHECKIN_SHORTCUT)
    expect(plugin.register).toHaveBeenCalledWith(QUICK_CHECKIN_SHORTCUT, expect.any(Function))
    const calls = plugin.register.mock.calls as unknown as Array<[string, () => void]>
    calls[0]?.[1]?.()
    expect(handler).toHaveBeenCalled()
  })

  it('插件注册失败时返回 false，不抛出', async () => {
    ;(window as unknown as Record<string, unknown>).__TAURI_INTERNALS__ = {}
    plugin.register.mockRejectedValueOnce(new Error('conflict'))
    expect(await registerQuickCheckIn(vi.fn())).toBe(false)
  })

  it('注销只在已注册时调用', async () => {
    ;(window as unknown as Record<string, unknown>).__TAURI_INTERNALS__ = {}
    plugin.isRegistered.mockResolvedValueOnce(false)
    await unregisterQuickCheckIn()
    expect(plugin.unregister).not.toHaveBeenCalled()
  })
})

it('关闭发生在异步注册返回前，晚到的注册不能残留或回调', async () => {
  vi.stubGlobal('__TAURI_INTERNALS__', {})
  let release!: () => void
  let entered!: () => void
  const start = new Promise<void>((resolve) => {
    entered = resolve
  })
  const finish = new Promise<void>((resolve) => {
    release = resolve
  })
  let active = false
  plugin.isRegistered.mockImplementation(async () => active)
  plugin.register.mockImplementationOnce(async () => {
    entered()
    await finish
    active = true
    return undefined
  })
  plugin.unregister.mockImplementationOnce(async () => {
    active = false
    return undefined
  })
  const handler = vi.fn()
  try {
    const registering = registerQuickCheckIn(handler)
    await start
    const stopping = unregisterQuickCheckIn()
    await new Promise<void>((resolve) => setTimeout(resolve, 0))
    release()
    await Promise.all([registering, stopping])
    const callback = (plugin.register.mock.calls as unknown as Array<[string, () => void]>)[0][1]
    callback()
    expect.soft(active).toBe(false)
    expect(handler).not.toHaveBeenCalled()
  } finally {
    vi.unstubAllGlobals()
    plugin.isRegistered.mockReset().mockResolvedValue(false)
    plugin.unregister.mockReset().mockResolvedValue(undefined)
  }
})

it('快速关开仅新绑定按下有效，释放和旧回调不二次唤醒', async () => {
  vi.stubGlobal('__TAURI_INTERNALS__', {})
  try {
    const old = vi.fn(),
      current = vi.fn()
    expect(await registerQuickCheckIn(old)).toBe(true)
    const [, ok] = await Promise.all([unregisterQuickCheckIn(), registerQuickCheckIn(current)])
    expect(ok).toBe(true)
    const callbacks = plugin.register.mock.calls as unknown as Array<
      [string, (event: { state: string }) => void]
    >
    for (const [, cb] of callbacks) {
      cb({ state: 'Pressed' })
      cb({ state: 'Released' })
    }
    expect(old).not.toHaveBeenCalled()
    expect(current).toHaveBeenCalledTimes(1)
  } finally {
    vi.unstubAllGlobals()
  }
})
