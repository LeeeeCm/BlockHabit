import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import Stats from './Stats'
import { useAppStore } from '../store/appStore'
import { currentStreak } from '../logic/streak'
import type { CheckIn, Habit } from '../types'

/**
 * 统计页拆分守门（D-20261124-082）：
 * 只钉「两种视图都真实渲染、切换后手账条目出现」，不测画布与导出细节。
 */
vi.mock('../components/Heatmap', () => ({ Heatmap: () => null }))
vi.mock('../components/GuideTip', () => ({ GuideTip: () => null }))
vi.mock('../logic/streak', async (importOriginal) => {
  const streak = await importOriginal<typeof import('../logic/streak')>()
  return { ...streak, currentStreak: vi.fn(streak.currentStreak) }
})
vi.mock('../components/MemorabiliaDialog', () => ({
  MemorabiliaDialog: () => <div data-testid="memorabilia" />
}))

;(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const habit: Habit = {
  id: 'h1',
  name: '阅读',
  frequency: { type: 'daily' },
  createdAt: '2026-11-01T00:00:00.000Z',
  kind: 'instant'
}

const checkIn: CheckIn = {
  id: 'c1',
  habitId: 'h1',
  date: '2026-11-20',
  at: '2026-11-20T09:00:00.000Z',
  note: '读完一章'
}

let root: Root | null = null
let container: HTMLDivElement | null = null

function renderStats(): HTMLDivElement {
  container = document.createElement('div')
  document.body.appendChild(container)
  root = createRoot(container)
  act(() => {
    root?.render(<Stats />)
  })
  return container
}

function clickByText(target: HTMLElement, text: string): void {
  const button = Array.from(target.querySelectorAll('button')).find((b) =>
    b.textContent?.includes(text)
  )
  if (!button) throw new Error(`button not found: ${text}`)
  act(() => {
    button.dispatchEvent(new MouseEvent('click', { bubbles: true }))
  })
}

beforeEach(() => {
  useAppStore.setState({
    habits: [habit],
    checkIns: [checkIn],
    repairBricks: 2,
    settings: { ...useAppStore.getState().settings, language: 'zh' }
  })
})

afterEach(() => {
  if (root) act(() => root?.unmount())
  root = null
  container?.remove()
  container = null
})

describe('Stats 拆分后的两种视图', () => {
  it('默认渲染指标视图：习惯名与页面标题都在', () => {
    const view = renderStats()
    expect(view.textContent).toContain('阅读')
    expect(view.textContent).toContain('指标热图')
    expect(view.querySelector('.stats-header-actions')).not.toBeNull()
  })

  it('切到手账视图后显示随笔条目与检索框', () => {
    const view = renderStats()
    clickByText(view, '手账')
    expect(view.textContent).toContain('读完一章')
    expect(view.querySelector('input[type="text"]')).not.toBeNull()
  })

  it('updates the chronicle without deriving streak rows until the metrics view is shown', () => {
    const view = renderStats()
    clickByText(view, '手账')
    const streak = vi.mocked(currentStreak)
    streak.mockClear()
    act(() => {
      useAppStore.setState({ checkIns: [{ ...checkIn, note: '更新手账' }] })
    })
    expect(view.textContent).toContain('更新手账')
    expect.soft(streak).not.toHaveBeenCalled()

    clickByText(view, '指标')
    expect(view.textContent).toContain('更新手账')
    expect(streak).toHaveBeenCalledTimes(1)
  })

  it('手账视图不显示已撤销的打卡', () => {
    useAppStore.setState({
      checkIns: [{ ...checkIn, deletedAt: '2026-11-21T09:00:00.000Z' }]
    })
    const view = renderStats()
    clickByText(view, '手账')
    expect(view.textContent).not.toContain('读完一章')
  })

  it('归档习惯后统计卡、手账与回声仍然保留', () => {
    useAppStore.getState().archiveHabit(habit.id)
    const view = renderStats()
    expect(view.textContent).toContain('阅读')
    clickByText(view, '手账')
    expect(view.textContent).toContain('读完一章')
  })

  it('页头副标的累计专注前只有一个分隔点', () => {
    useAppStore.setState({ checkIns: [{ ...checkIn, actualMinutes: 30 }] })
    const view = renderStats()
    expect(view.textContent).not.toMatch(/·\s*·/)
  })

  it('页头纪念品入口打开纪念品中心', () => {
    const view = renderStats()
    clickByText(view, '纪念品')
    expect(view.querySelector('[data-testid="memorabilia"]')).not.toBeNull()
  })

  it('滚动容器铺满整行，左右留白也在滚轮命中区内', () => {
    const view = renderStats()
    const scroll = view.querySelector<HTMLElement>('.stats-page-container')
    expect(scroll).not.toBeNull()
    expect(scroll?.style.width).toBe('100%')
    expect(scroll?.style.maxWidth).toBe('')
    expect(scroll?.style.margin).toBe('')
    expect(scroll?.style.overflowY).toBe('auto')
  })
})

it('手账允许独立筛选自定义心境，切回后显示其它随笔', () => {
  useAppStore.setState({
    checkIns: [
      checkIn,
      { ...checkIn, id: 'custom', note: undefined, moodNote: '松一口气' },
      { ...checkIn, id: 'gone', moodNote: '已撤销', deletedAt: checkIn.at }
    ]
  })
  const view = renderStats()
  clickByText(view, '手账')
  clickByText(view, '自定义心境')
  expect(view.textContent).toContain('松一口气')
  expect(view.textContent).not.toContain('“”')
  expect(view.textContent).not.toContain('读完一章')
  expect(view.textContent).not.toContain('已撤销')
  expect(view.querySelector('.micro-mood-group [aria-pressed="true"]')?.textContent).toBe(
    '自定义心境'
  )
  clickByText(view, '自定义心境')
  expect(view.textContent).toContain('读完一章')
})
