import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { expect, it, vi } from 'vitest'
import { getTranslation } from '../i18n'
import { dayCompletionRatio } from '../logic/checkin'
import { currentStreak } from '../logic/streak'
import { useAppStore } from '../store/appStore'
import { MonthlyPosterModal } from './MonthlyPosterModal'

vi.mock('../logic/checkin', async (importOriginal) => {
  const checkin = await importOriginal<typeof import('../logic/checkin')>()
  return { ...checkin, dayCompletionRatio: vi.fn(checkin.dayCompletionRatio) }
})

vi.mock('../logic/streak', async (importOriginal) => {
  const streak = await importOriginal<typeof import('../logic/streak')>()
  return { ...streak, currentStreak: vi.fn(streak.currentStreak) }
})

vi.mock('../render/modelStage', () => ({ paintModelStage: vi.fn() }))

it('draws new poster quotes without recomputing the matrix and streaks', () => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-11-11T10:00:00'))
  const noop = () => {}
  const fillText = vi.fn()
  const ctx = {
    beginPath: noop,
    clip: noop,
    fill: noop,
    fillRect: noop,
    fillText,
    lineTo: noop,
    measureText: (text: string) => ({ width: text.length * 10 }),
    moveTo: noop,
    restore: noop,
    roundRect: noop,
    save: noop,
    scale: noop,
    stroke: noop
  }
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
    ctx as unknown as CanvasRenderingContext2D
  )
  const before = useAppStore.getState()
  useAppStore.setState({
    settings: { ...before.settings, language: 'zh' },
    habits: [{ id: 'h1', name: '读书', frequency: { type: 'daily' }, createdAt: '2026-01-01' }],
    checkIns: [
      { id: 'a', habitId: 'h1', date: '2026-11-11', at: '2026-11-11T09:00:00', note: '甲' },
      { id: 'b', habitId: 'h1', date: '2026-11-10', at: '2026-11-10T09:00:00', note: '乙' }
    ]
  })
  const container = document.createElement('div')
  document.body.appendChild(container)
  const root = createRoot(container)

  try {
    const ratio = vi.mocked(dayCompletionRatio)
    const streak = vi.mocked(currentStreak)
    ratio.mockClear()
    streak.mockClear()
    act(() => root.render(<MonthlyPosterModal onClose={vi.fn()} />))
    expect(fillText.mock.calls.some(([text]) => text === '“甲”')).toBe(true)
    expect.soft(ratio).toHaveBeenCalledTimes(11)
    expect(streak).toHaveBeenCalledTimes(1)
    ratio.mockClear()
    streak.mockClear()
    fillText.mockClear()

    const title = getTranslation('zh').poster.cycleQuoteTooltip
    const cycle = [...container.querySelectorAll('button')].find((button) => button.title === title)
    expect(cycle).toBeDefined()
    act(() => cycle!.click())
    expect(fillText.mock.calls.some(([text]) => text === '“乙”')).toBe(true)
    expect.soft(ratio).not.toHaveBeenCalled()
    expect(streak).not.toHaveBeenCalled()
  } finally {
    act(() => root.unmount())
    container.remove()
    useAppStore.setState(before)
    vi.restoreAllMocks()
    vi.useRealTimers()
  }
})
