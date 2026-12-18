import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { paintPet } from '../render/petCanvas'
import { PetWindow } from './PetWindow'

const native = vi.hoisted(() => ({
  visible: vi.fn<() => Promise<boolean>>(),
  events: new Map<string, (e: { payload: unknown }) => void>()
}))

vi.mock('../platform/runtime', () => ({ isTauriRuntime: () => true, inTauri: true }))
vi.mock('../platform/windowLayout', () => ({
  loadPetPosition: () => null,
  savePetPosition: vi.fn()
}))
vi.mock('@tauri-apps/api/window', () => ({
  currentMonitor: async () => null,
  getCurrentWindow: () => ({
    isVisible: native.visible,
    setPosition: vi.fn().mockResolvedValue(undefined)
  }),
  LogicalPosition: class {}
}))
vi.mock('@tauri-apps/api/event', () => ({
  listen: async (name: string, fn: (e: { payload: unknown }) => void) => {
    native.events.set(name, fn)
    return () => native.events.delete(name)
  }
}))
vi.mock('../render/petCanvas', async (original) => ({
  ...(await original<typeof import('../render/petCanvas')>()),
  paintPet: vi.fn()
}))

let root: Root
beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  vi.useFakeTimers({
    toFake: [
      'performance',
      'requestAnimationFrame',
      'cancelAnimationFrame',
      'setTimeout',
      'clearTimeout'
    ]
  })
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
    setTransform: vi.fn(),
    clearRect: vi.fn(),
    measureText: () => ({ width: 18 }),
    roundRect: vi.fn(),
    beginPath: vi.fn(),
    fill: vi.fn(),
    stroke: vi.fn(),
    fillText: vi.fn(),
    save: vi.fn(),
    translate: vi.fn(),
    scale: vi.fn(),
    restore: vi.fn()
  } as unknown as CanvasRenderingContext2D)
  vi.mocked(paintPet).mockClear()
  native.visible.mockReset().mockResolvedValue(true)
  root = createRoot(document.createElement('div'))
})

afterEach(async () => {
  await act(async () => root.unmount())
  native.events.clear()
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

const send = (visible: boolean) => native.events.get('pet-visibility')?.({ payload: visible })

it('WebView2 页面未报告隐藏时，原生隐藏仍取消绘制与唤醒，显示后恢复', async () => {
  expect(document.hidden).toBe(false)
  await act(async () => root.render(<PetWindow />))
  act(() => vi.advanceTimersByTime(100))
  const before = vi.mocked(paintPet).mock.calls.length
  expect(before).toBeGreaterThan(0)
  act(() => {
    send(false)
    native.events.get('pet-config')?.({
      payload: { total: 0, done: 0, roam: true, size: 'medium' }
    })
    document.dispatchEvent(new Event('visibilitychange'))
    vi.advanceTimersByTime(13000)
  })
  expect(paintPet).toHaveBeenCalledTimes(before)
  expect(vi.getTimerCount()).toBe(0)
  act(() => {
    send(true)
    vi.advanceTimersByTime(50)
  })
  expect(vi.mocked(paintPet).mock.calls.length).toBeGreaterThan(before)
})

it('监听注册之前已隐藏的窗口不启动动画', async () => {
  native.visible.mockResolvedValue(false)
  await act(async () => root.render(<PetWindow />))
  act(() => vi.advanceTimersByTime(5000))
  expect(paintPet).not.toHaveBeenCalled()
})

it('迟到的初始可见性查询不能覆盖新事件', async () => {
  let resolve!: (v: boolean) => void
  native.visible.mockReturnValue(
    new Promise((r) => {
      resolve = r
    })
  )
  await act(async () => root.render(<PetWindow />))
  await act(async () => {
    send(false)
    resolve(true)
  })
  act(() => vi.advanceTimersByTime(1000))
  expect(paintPet).not.toHaveBeenCalled()
})

it('进度增加只跳一次，2.6 秒气泡到期后重绘清除，同一进度不重新发放', async () => {
  await act(async () => root.render(<PetWindow />))
  const ctx = document.createElement('canvas').getContext('2d')!
  const advance = (ms: number) =>
    act(() => {
      vi.advanceTimersByTime(ms)
    })
  const sendConfig = () =>
    native.events.get('pet-config')?.({
      payload: { done: 1, total: 5, roam: false, size: 'medium' }
    })
  advance(100)
  act(() => {
    sendConfig()
  })
  advance(500)
  const poses = vi.mocked(paintPet).mock.calls.map(([, options]) => options)
  expect(poses.some((v) => v.mood === 'happy' && (v.pose?.lift ?? 0) > 7)).toBe(true)
  expect(ctx.fillText).toHaveBeenCalledWith('1/5', 48, 18)
  advance(1950)
  expect(vi.mocked(paintPet).mock.calls.at(-1)?.[1].mood).toBe('idle')
  act(() => {
    sendConfig()
  })
  advance(80)
  const bubbleCount = vi.mocked(ctx.fillText).mock.calls.length
  expect(bubbleCount).toBeGreaterThan(1)
  const clears = vi.mocked(ctx.clearRect).mock.calls.length
  advance(180)
  expect(vi.mocked(ctx.clearRect).mock.calls.length).toBeGreaterThan(clears)
  act(() => {
    sendConfig()
  })
  advance(100)
  expect(vi.mocked(ctx.fillText).mock.calls.length).toBe(bubbleCount)
  expect(vi.mocked(paintPet).mock.calls.at(-1)?.[1].mood).toBe('idle')
})
