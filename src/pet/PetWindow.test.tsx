import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { paintPet } from '../render/petCanvas'
import { PetWindow } from './PetWindow'

vi.mock('../render/petCanvas', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../render/petCanvas')>()),
  paintPet: vi.fn()
}))

let root: Root | undefined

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
  vi.spyOn(Math, 'random').mockReturnValue(0)
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
    setTransform: vi.fn(),
    clearRect: vi.fn(),
    save: vi.fn(),
    translate: vi.fn(),
    scale: vi.fn(),
    restore: vi.fn()
  } as unknown as CanvasRenderingContext2D)
  vi.mocked(paintPet).mockClear()
  root = createRoot(document.createElement('div'))
  act(() => root?.render(<PetWindow preview />))
})

afterEach(() => {
  act(() => root?.unmount())
  root = undefined
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

it('paints the resting pixels once and wakes at both ends of the first blink', () => {
  const calls = vi.mocked(paintPet).mock.calls
  const lastPaint = () => calls[calls.length - 1]?.[1]
  act(() => vi.advanceTimersByTime(2000))
  expect.soft(calls).toHaveLength(1)
  expect(lastPaint()?.blinking).toBe(false)

  act(() => vi.advanceTimersByTime(240))
  expect(lastPaint()?.blinking).toBe(true)
  expect.soft(calls).toHaveLength(2)

  act(() => vi.advanceTimersByTime(160))
  expect(lastPaint()?.blinking).toBe(false)
  expect.soft(calls).toHaveLength(3)
})

it('页面隐藏后不再排帧重绘，恢复可见后重绘一次落定（T-063/D-20261213-007）', () => {
  act(() => vi.advanceTimersByTime(2500))
  const baseline = vi.mocked(paintPet).mock.calls.length
  Object.defineProperty(document, 'hidden', { value: true, configurable: true })
  act(() => {
    document.dispatchEvent(new Event('visibilitychange'))
    vi.advanceTimersByTime(5000)
  })
  expect(vi.mocked(paintPet).mock.calls.length).toBe(baseline)

  Object.defineProperty(document, 'hidden', { value: false, configurable: true })
  act(() => {
    document.dispatchEvent(new Event('visibilitychange'))
    vi.advanceTimersByTime(20)
  })
  // 恢复可见后必须重绘至少一次（落定到最新姿态），但次数有界，不是失控增长
  const afterShow = vi.mocked(paintPet).mock.calls.length
  expect(afterShow - baseline).toBeGreaterThanOrEqual(1)
  expect(afterShow - baseline).toBeLessThanOrEqual(3)
})

it('prefers-reduced-motion：只画静止姿态，不排走动/眨眼/idle 唤醒', () => {
  // 重挂载一个 reduce 环境的实例
  act(() => root?.unmount())
  const originalMatchMedia = window.matchMedia
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches: query.includes('prefers-reduced-motion'),
    media: query,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
    onchange: null,
    dispatchEvent: vi.fn()
  })) as unknown as typeof window.matchMedia
  vi.mocked(paintPet).mockClear()
  root = createRoot(document.createElement('div'))
  act(() => root?.render(<PetWindow preview />))
  act(() => vi.advanceTimersByTime(9000))
  const calls = vi.mocked(paintPet).mock.calls.length
  // 静止姿态至少画出一帧（不能黑窗），但 9 秒内只有最初的一两帧静态绘制（原实测 reduce 下 63 次重绘）
  expect(calls).toBeGreaterThanOrEqual(1)
  expect(calls).toBeLessThanOrEqual(2)
  window.matchMedia = originalMatchMedia
})
