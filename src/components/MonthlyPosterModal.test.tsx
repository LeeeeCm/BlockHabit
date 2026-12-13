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

function setupCanvas() {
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
  return { fillText }
}

it('draws new poster quotes without recomputing the matrix and streaks', () => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-11-11T10:00:00'))
  const { fillText } = setupCanvas()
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

it('月报分钟只计存活记录；最长连续按单位分取（D-20261213-008）', () => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-11-11T10:00:00'))
  const { fillText } = setupCanvas()
  const before = useAppStore.getState()
  useAppStore.setState({
    settings: { ...before.settings, language: 'zh' },
    habits: [
      {
        id: 'h1',
        name: '读书',
        frequency: { type: 'daily' },
        kind: 'focus',
        createdAt: '2026-01-01'
      }
    ],
    checkIns: [
      // 墓碑 120 分钟：不得计入月度专注时长
      {
        id: 'tomb',
        habitId: 'h1',
        date: '2026-11-05',
        at: '2026-11-05T09:00:00',
        actualMinutes: 120,
        deletedAt: '2026-11-06T09:00:00'
      },
      // 存活 30 分钟 → 0.5h，不是 (120+30)/60=2.5h
      {
        id: 'live',
        habitId: 'h1',
        date: '2026-11-11',
        at: '2026-11-11T09:00:00',
        actualMinutes: 30
      },
      { id: 'live2', habitId: 'h1', date: '2026-11-10', at: '2026-11-10T09:00:00' }
    ],
    builds: []
  })
  const container = document.createElement('div')
  document.body.appendChild(container)
  const root = createRoot(container)
  try {
    act(() => root.render(<MonthlyPosterModal onClose={vi.fn()} />))
    const texts = fillText.mock.calls.map(([text]) => String(text))
    expect(texts).toContain('0.5h')
    expect(texts).not.toContain('2.5h')
    // 连续两天 daily → 2d
    expect(texts).toContain('2d')
    expect(texts.some((text) => text.includes('w'))).toBe(false)

    // 切换夹具：daily 2 天 + weekly 1 周 → 混合单位 '2d / 1w'（同一 root 重渲染）
    fillText.mockClear()
    act(() =>
      useAppStore.setState({
        habits: [
          {
            id: 'h1',
            name: '读书',
            frequency: { type: 'daily' },
            kind: 'focus',
            createdAt: '2026-01-01'
          },
          {
            id: 'hw',
            name: '周跑',
            frequency: { type: 'weekly', times: 1 },
            kind: 'instant',
            createdAt: '2026-01-01'
          }
        ],
        checkIns: [
          { id: 'd1', habitId: 'h1', date: '2026-11-11', at: '2026-11-11T09:00:00' },
          { id: 'd2', habitId: 'h1', date: '2026-11-10', at: '2026-11-10T09:00:00' },
          { id: 'w1', habitId: 'hw', date: '2026-11-08', at: '2026-11-08T09:00:00' }
        ]
      })
    )
    const texts2 = fillText.mock.calls.map(([text]) => String(text))
    expect(texts2).toContain('2d / 1w')
  } finally {
    act(() => root.unmount())
    container.remove()
    useAppStore.setState(before)
    vi.restoreAllMocks()
    vi.useRealTimers()
  }
})
