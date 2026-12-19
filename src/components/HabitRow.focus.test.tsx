import { act } from 'react'
import { renderReact } from '../testSupport/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { HabitRow } from './HabitRow'
import type { Habit } from '../types'
import { useAppStore } from '../store/appStore'
import { useTimerStore } from '../store/timerStore'
import { getTranslation } from '../i18n'

/**
 * B4 回归（D-20261110-064）：计时存档可能包含延长记录。
 * 今日页应按有效目标判断到点时间并入账，不能在原目标提前显示确认态。
 * 用 fake timers 固定 now，不真实等待。
 */
const MINUTE = 60_000
const TARGET_MINUTES = 25
const BASE_MS = new Date('2026-09-30T09:00:00+08:00').getTime()
const DAY = '2026-09-30'

const focusHabit: Habit = {
  id: 'h-focus',
  name: '深度阅读',
  frequency: { type: 'daily' },
  kind: 'focus',
  targetMinutes: TARGET_MINUTES,
  createdAt: '2026-09-01T00:00:00.000Z'
}

const zh = getTranslation('zh')

function renderRow(done = false) {
  return renderReact(
    <HabitRow habit={focusHabit} done={done} streak={0} day={DAY} onCheck={vi.fn()} />
  )
}

describe('HabitRow 专注会话同步（B4 回归）', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(BASE_MS)
    localStorage.clear()
    useTimerStore.setState({ sessions: {} })
    useAppStore.setState({
      habits: [focusHabit],
      checkIns: [],
      builds: [],
      activeBlueprintId: 'plant',
      completedBlueprintIds: [],
      settings: { theme: 'light', language: 'zh' },
      dayClaims: []
    })
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it.each([
    [-1, '25:00', 0],
    [0, '25:00', 0],
    [59_000, '24:01', 0],
    [60_000, '24:00', 1]
  ] as const)(
    '起点偏移 %i ms 时倒计时不超目标，已过时间仅显示整分钟',
    (offset, remaining, minutes) => {
      useTimerStore.getState().start(focusHabit.id, TARGET_MINUTES * MINUTE)
      vi.setSystemTime(BASE_MS + offset)
      const { container, unmount } = renderRow()
      try {
        expect(container.textContent).toContain(remaining)
        expect(container.textContent).toContain(zh.today.focusedMinutes(minutes))
        expect(useAppStore.getState().checkIns).toHaveLength(0)
      } finally {
        unmount()
      }
    }
  )

  it('延长一次后仍显示「进行中/剩余」，不会在原目标提前进入确认态', () => {
    useTimerStore.getState().start(focusHabit.id, TARGET_MINUTES * MINUTE)
    expect(useTimerStore.getState().extend(focusHabit.id)).toBe(true) // extensions=1 → 有效 30 分钟
    // 已过原目标（25 分钟），但离延长后的有效目标还有 4 分钟
    vi.setSystemTime(BASE_MS + 26 * MINUTE)

    const { container, unmount } = renderRow()
    const text = container.textContent ?? ''
    // 进行中：显示已专注分钟 + 剩余倒计时（04:00）
    expect(text).toContain(zh.today.focusedMinutes(26))
    expect(text).toMatch(/04:00|03:5\d/)
    // 不显示到点确认态的可见文案
    expect(text).not.toContain(zh.today.timingTooltip)
    unmount()
  })

  it('未延长时同一时刻（26 分钟）已是确认态 —— 证明上面的用例确实在测延长同步', () => {
    useTimerStore.getState().start(focusHabit.id, TARGET_MINUTES * MINUTE)
    vi.setSystemTime(BASE_MS + 26 * MINUTE)

    const { container, unmount } = renderRow()
    const text = container.textContent ?? ''
    expect(text).toContain(zh.today.timingTooltip)
    expect(text).not.toContain(zh.today.focusedMinutes(26))
    unmount()
  })

  it('延长后的有效目标到点才显示确认态（30 分钟整）', () => {
    useTimerStore.getState().start(focusHabit.id, TARGET_MINUTES * MINUTE)
    expect(useTimerStore.getState().extend(focusHabit.id)).toBe(true)
    vi.setSystemTime(BASE_MS + 30 * MINUTE)

    const { container, unmount } = renderRow()
    const text = container.textContent ?? ''
    expect(text).toContain(zh.today.timingTooltip)
    const confirm = [...container.querySelectorAll('button')].find(
      (button) => button.textContent === zh.common.complete
    )
    expect(confirm).toBeTruthy()
    unmount()
  })

  it('延长两次后有效目标 35 分钟：第 31 分钟仍在进行中，第 35 分钟才确认', () => {
    useTimerStore.getState().start(focusHabit.id, TARGET_MINUTES * MINUTE)
    expect(useTimerStore.getState().extend(focusHabit.id)).toBe(true)
    expect(useTimerStore.getState().extend(focusHabit.id)).toBe(true) // extensions=2 → 有效 35 分钟

    vi.setSystemTime(BASE_MS + 31 * MINUTE)
    const first = renderRow()
    expect(first.container.textContent).toContain(zh.today.focusedMinutes(31))
    expect(first.container.textContent).toMatch(/04:00|03:5\d/)
    expect(first.container.textContent).not.toContain(zh.today.timingTooltip)
    first.unmount()

    vi.setSystemTime(BASE_MS + 35 * MINUTE)
    const second = renderRow()
    expect(second.container.textContent).toContain(zh.today.timingTooltip)
    second.unmount()
  })

  it('卡片已达标但会话仍在运行：保留取消入口，不显示完成按钮', () => {
    useTimerStore.getState().start(focusHabit.id, TARGET_MINUTES * MINUTE)
    vi.setSystemTime(BASE_MS + 5 * MINUTE)

    const { container, unmount } = renderRow(true)
    const buttons = [...container.querySelectorAll('button')]
    expect(container.textContent).toContain(zh.today.focusedMinutes(5))
    expect(buttons.some((b) => b.textContent === zh.today.cancelTimer)).toBe(true)
    expect(buttons.some((b) => b.textContent === zh.common.complete)).toBe(false)
    unmount()
  })
})

describe('专注三入口统一开始计时（D-20261213-001）', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(BASE_MS)
    localStorage.clear()
    useTimerStore.setState({ sessions: {} })
    useAppStore.setState({
      habits: [focusHabit],
      checkIns: [],
      builds: [],
      activeBlueprintId: 'plant',
      completedBlueprintIds: [],
      settings: { theme: 'light', language: 'zh' },
      dayClaims: []
    })
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  function clickStatus(container: HTMLElement) {
    const btn = container.querySelector<HTMLButtonElement>('.status-btn')
    expect(btn).toBeTruthy()
    act(() => btn!.click())
  }

  it('未计时专注卡：点状态按钮只开始计时，不写记录、不掉块', () => {
    const { container, unmount } = renderRow()
    const checkInsBefore = useAppStore.getState().checkIns.length
    const buildsBefore = useAppStore.getState().builds.length
    clickStatus(container)
    expect(useAppStore.getState().checkIns.length).toBe(checkInsBefore)
    expect(useAppStore.getState().builds.length).toBe(buildsBefore)
    expect(useTimerStore.getState().sessions[focusHabit.id]).toBeTruthy()
    expect(container.textContent).toContain(zh.today.focusedMinutes(0))
    unmount()
  })

  it('未计时专注卡：键盘聚焦后回车（等效点击）同样只开始计时', () => {
    const { container, unmount } = renderRow()
    const btn = container.querySelector<HTMLButtonElement>('.status-btn')!
    btn.focus()
    expect(document.activeElement).toBe(btn)
    act(() => btn.click())
    expect(useAppStore.getState().checkIns.length).toBe(0)
    expect(useTimerStore.getState().sessions[focusHabit.id]).toBeTruthy()
    unmount()
  })

  it('到点会话：点状态按钮按含延长时间的有效目标入账', () => {
    useTimerStore.getState().start(focusHabit.id, TARGET_MINUTES * MINUTE)
    expect(useTimerStore.getState().extend(focusHabit.id)).toBe(true) // 有效 30 分钟
    vi.setSystemTime(BASE_MS + 30 * MINUTE)
    const { container, unmount } = renderRow()
    clickStatus(container)
    const entries = useAppStore.getState().checkIns
    expect(entries.length).toBe(1)
    expect(entries[0].actualMinutes).toBe(30)
    unmount()
  })

  it('未延长会话到点：入账 25 分钟（与原目标一致）', () => {
    useTimerStore.getState().start(focusHabit.id, TARGET_MINUTES * MINUTE)
    vi.setSystemTime(BASE_MS + 25 * MINUTE)
    const { container, unmount } = renderRow()
    clickStatus(container)
    const entries = useAppStore.getState().checkIns
    expect(entries.length).toBe(1)
    expect(entries[0].actualMinutes).toBe(TARGET_MINUTES)
    unmount()
  })
})
