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
