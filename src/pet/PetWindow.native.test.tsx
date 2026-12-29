import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { paintPet } from '../render/petCanvas'
import { PetWindow } from './PetWindow'
import * as petWindow from '../platform/petWindow'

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
  emitTo: vi.fn(async () => {}),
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
})

const send = (visible: boolean) => native.events.get('pet-visibility')?.({ payload: visible })

it('头顶区域随尺寸和气泡切换，气泡到期收回，连续帧不重复设置', async () => {
  const setTop = vi.spyOn(petWindow, 'setPetHitTop').mockResolvedValue(undefined)
  await act(async () => root.render(<PetWindow />))
  const advance = (ms: number) =>
    act(() => {
      vi.advanceTimersByTime(ms)
    })
  advance(100)
  const medium = setTop.mock.calls[0][0]
  expect(medium).toBeGreaterThan(0)
  const update = (done: number) =>
    native.events.get('pet-config')?.({
      payload: { done, total: 5, roam: false, size: 'small' }
    })
  update(0)
  advance(100)
  const small = setTop.mock.calls[1][0]
  expect(small).toBeGreaterThan(medium)
  update(1)
  advance(2500)
  expect(setTop.mock.calls).toEqual([[medium], [small], [0]])
  advance(200)
  expect(setTop.mock.calls).toEqual([[medium], [small], [0], [small]])
})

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

it('提醒时保留睁眼表情，关闭再打开同一条待办不重复打扰', async () => {
  vi.spyOn(Math, 'random').mockReturnValue(0)
  await act(async () => root.render(<PetWindow />))
  const ctx = document.createElement('canvas').getContext('2d')!
  const due = { count: 1, firedAt: Date.now() }
  const config = (visible: boolean) =>
    native.events.get('pet-config')?.({
      payload: { done: 0, total: 1, roam: false, size: 'medium', due: visible ? due : undefined }
    })
  act(() => {
    config(true)
    vi.advanceTimersByTime(2500)
  })
  const frames = vi.mocked(paintPet).mock.calls.map(([, frame]) => frame)
  expect(frames.some((f) => f.mood === 'ready')).toBe(true)
  expect(frames.some((f) => f.mood === 'ready' && f.blinking)).toBe(false)
  act(() => {
    config(false)
    vi.advanceTimersByTime(100)
  })
  vi.mocked(ctx.fillText).mockClear()
  act(() => {
    config(true)
    vi.advanceTimersByTime(300)
  })
  expect(ctx.fillText).not.toHaveBeenCalled()
})

it('拖动和点按分开，安静模式点按也回应，双击仍打开主窗', async () => {
  const open = vi.spyOn(petWindow, 'petOpenMain').mockResolvedValue()
  await act(async () => root.render(<PetWindow />))
  const canvas = vi.mocked(HTMLCanvasElement.prototype.getContext).mock
    .contexts[0] as HTMLCanvasElement
  const ctx = canvas.getContext('2d')!
  const fire = (type: string, x = 10) =>
    canvas.dispatchEvent(new MouseEvent(type, { screenX: x, button: 0 }))
  act(() => {
    native.events.get('pet-config')?.({
      payload: { done: 1, total: 2, roam: true, mode: 'quiet', size: 'medium' }
    })
    fire('pointerdown')
    fire('pointermove', 80)
    fire('pointerup', 80)
    vi.advanceTimersByTime(100)
  })
  expect(ctx.fillText).not.toHaveBeenCalled()
  act(() => {
    fire('pointerdown')
    fire('pointerup')
    vi.advanceTimersByTime(100)
  })
  expect(ctx.fillText).toHaveBeenCalledWith('1/2', 48, 18)
  expect(open).not.toHaveBeenCalled()
  act(() => {
    fire('pointerdown')
    fire('pointerup')
    vi.advanceTimersByTime(15000)
  })
  expect(open).toHaveBeenCalledTimes(1)
  const frames = vi.mocked(paintPet).mock.calls.map(([, frame]) => frame)
  expect(frames.some((f) => f.blinking)).toBe(true)
  expect(frames.some((f) => f.pose?.turn)).toBe(false)
})

it('按压暂时压缩姿态，取消立即恢复，不留下点击或跳跃', async () => {
  await act(async () => root.render(<PetWindow />))
  const canvas = vi.mocked(HTMLCanvasElement.prototype.getContext).mock
    .contexts[0] as HTMLCanvasElement
  const fire = (type: string) =>
    act(() => {
      canvas.dispatchEvent(new MouseEvent(type, { button: 0 }))
      vi.advanceTimersByTime(100)
    })
  fire('pointerdown')
  expect(vi.mocked(paintPet).mock.calls.at(-1)?.[1].pose?.scaleY).toBeLessThan(1)
  fire('pointercancel')
  expect(vi.mocked(paintPet).mock.calls.at(-1)?.[1].pose?.scaleY).toBe(1)
  expect(canvas.getContext('2d')!.fillText).not.toHaveBeenCalled()
})
