import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { HabitRow } from './HabitRow'
import type { Habit } from '../types'
import { useAppStore } from '../store/appStore'
import { useTimerStore } from '../store/timerStore'
import { todayKey } from '../logic/dates'

/**
 * D-20261213-001：量化步进与被拒点击的反馈口径。
 * - 中途加减：只有卡内浮标/进度条，不进全局「已打卡」（onCheck 不触发）；
 * - 首次跨过目标：才走完成反馈，且只掉一块；
 * - 被规则拒绝的点击（快速双击第二击）：无任何成功反馈。
 */

const counterHabit: Habit = {
  id: 'h-water',
  name: '喝水',
  frequency: { type: 'daily' },
  kind: 'counter',
  targetValue: 2000,
  step: 250,
  unit: 'ml',
  createdAt: '2026-09-01T00:00:00.000Z'
}

const instantHabit: Habit = {
  id: 'h-instant',
  name: '瞬时在',
  frequency: { type: 'daily' },
  kind: 'instant',
  createdAt: '2026-09-01T00:00:00.000Z'
}

let day = ''
let root: Root | null = null
let container: HTMLDivElement | null = null

function seed(habits: Habit[]) {
  useAppStore.setState({
    habits,
    checkIns: [],
    builds: [],
    activeBlueprintId: 'plant',
    completedBlueprintIds: [],
    settings: { theme: 'light', language: 'zh' },
    dayClaims: []
  })
  useTimerStore.setState({ sessions: {} })
}

function renderRow(habit: Habit, onCheck: (res: never, h: Habit) => void) {
  container = document.createElement('div')
  document.body.appendChild(container)
  root = createRoot(container)
  act(() => {
    root!.render(
      <HabitRow habit={habit} done={false} streak={0} day={day} onCheck={onCheck as never} />
    )
  })
  return container
}

function clickButton(view: HTMLElement, ariaLabel: string) {
  const btn = view.querySelector<HTMLButtonElement>(`button[aria-label="${ariaLabel}"]`)
  expect(btn, `button ${ariaLabel}`).toBeTruthy()
  act(() => btn!.click())
}

beforeEach(() => {
  day = todayKey()
  localStorage.clear()
})

afterEach(() => {
  act(() => root?.unmount())
  container?.remove()
  root = null
  container = null
})

describe('量化习惯步进反馈（D-20261213-001）', () => {
  it('+、+、− 未达标：onCheck 从不触发（无全局「已打卡」）', () => {
    seed([counterHabit])
    const onCheck = vi.fn()
    const view = renderRow(counterHabit, onCheck as never)
    clickButton(view, '+250 ml')
    clickButton(view, '+250 ml')
    clickButton(view, '-250 ml')
    expect(onCheck).not.toHaveBeenCalled()
    // 卡内浮标仍按步进显示
    expect(view.textContent).toContain('-250 ml')
  })

  it('步进到 2000 首次跨目标：onCheck 调用一次且 res.placed 有块', () => {
    seed([counterHabit])
    const onCheck = vi.fn()
    const view = renderRow(counterHabit, onCheck as never)
    for (let i = 0; i < 8; i++) clickButton(view, '+250 ml')
    expect(onCheck).toHaveBeenCalledTimes(1)
    const [res] = onCheck.mock.calls[0]
    expect((res as { placed?: unknown }).placed).toBeTruthy()
    expect(useAppStore.getState().builds.length).toBe(1)
  })

  it('达标后 −250 再 +250：onCheck 触发（metNow）但不再掉第二块', () => {
    seed([counterHabit])
    const onCheck = vi.fn()
    const view = renderRow(counterHabit, onCheck as never)
    for (let i = 0; i < 8; i++) clickButton(view, '+250 ml')
    expect(onCheck).toHaveBeenCalledTimes(1)
    clickButton(view, '-250 ml')
    // 减量不触发完成反馈
    expect(onCheck).toHaveBeenCalledTimes(1)
    clickButton(view, '+250 ml')
    expect(onCheck).toHaveBeenCalledTimes(2)
    // 防重复奖励规则不变：当日已掉过块，第二块不存在
    expect(useAppStore.getState().builds.length).toBe(1)
  })
})

describe('被拒点击无成功反馈（D-20261213-001）', () => {
  it('快速双击瞬时习惯：onCheck 一次、checkIns 一条', () => {
    seed([instantHabit])
    const onCheck = vi.fn()
    const view = renderRow(instantHabit, onCheck as never)
    const btn = view.querySelector<HTMLButtonElement>('.status-btn')!
    // 同一渲染内同步连点两次：第二击被 store 规则拒绝
    act(() => {
      btn.click()
      btn.click()
    })
    expect(onCheck).toHaveBeenCalledTimes(1)
    expect(useAppStore.getState().checkIns.length).toBe(1)
  })
})

describe('连击防护与达标封项（D-20261213-001 二轮澄清）', () => {
  it('增量后同一 act 内两次减量：第二次被拒绝，存活值精确为 [250,-250]（总计 0）', () => {
    seed([counterHabit])
    const onCheck = vi.fn()
    const view = renderRow(counterHabit, onCheck as never)
    const up = view.querySelector<HTMLButtonElement>('button[aria-label="+250 ml"]')!
    const down = view.querySelector<HTMLButtonElement>('button[aria-label="-250 ml"]')!
    // 复现 [+250,-250,-250]：先一次增量让重渲染解除减量键 disabled，
    // 随后两次减量在同一 act 内连击 —— 第二次减量时计数已归零，
    // handler 必须按 store 最新值拒绝（闭包 counterVal 是陈旧的）。
    act(() => up.click())
    expect(down.disabled).toBe(false)
    act(() => {
      down.click()
      down.click()
    })
    const live = useAppStore
      .getState()
      .checkIns.filter((c) => !c.deletedAt)
      .map((c) => c.value ?? 0)
    expect(live).toEqual([250, -250])
    expect(live.reduce((sum, v) => sum + v, 0)).toBe(0)
  })

  it('同一 act 内十次快速增量：2000 目标封顶 8 条记录、奖励只发一次', () => {
    seed([counterHabit])
    const onCheck = vi.fn()
    const view = renderRow(counterHabit, onCheck as never)
    const up = view.querySelector<HTMLButtonElement>('button[aria-label="+250 ml"]')!
    // 增量键不随计数 disabled，同一 act 内十次连击全部到达处理器 ——
    // 防护必须在 handler 里按最新 store 值封项
    act(() => {
      for (let i = 0; i < 10; i++) up.click()
    })
    const entries = useAppStore.getState().checkIns.filter((c) => !c.deletedAt)
    // 达标后多余的两次增量被 guard 拒绝：250×8=2000 封顶
    expect(entries.length).toBe(8)
    expect(entries.reduce((sum, c) => sum + (c.value ?? 0), 0)).toBe(2000)
    // 完成反馈与积木奖励只有一次
    expect(onCheck).toHaveBeenCalledTimes(1)
    expect(useAppStore.getState().builds.length).toBe(1)
  })
})

describe('专注默认目标（D-20261213-001 复核）', () => {
  it('缺 targetMinutes 的专注习惯按状态钮启动 25 分钟计时，而不是当瞬时卡直接打卡', () => {
    const focusNoTarget: Habit = {
      id: 'h-focus',
      name: '专注',
      frequency: { type: 'daily' },
      kind: 'focus',
      createdAt: '2026-09-01T00:00:00.000Z'
    }
    seed([focusNoTarget])
    const onCheck = vi.fn()
    const view = renderRow(focusNoTarget, onCheck as never)
    act(() => view.querySelector<HTMLButtonElement>('.status-btn')!.click())
    const session = useTimerStore.getState().sessions['h-focus']
    expect(session).toBeTruthy()
    // 默认 25 分钟
    expect(session.targetMs).toBe(25 * 60_000)
    // 没有写入打卡记录（未完成的专注不算打卡）
    expect(useAppStore.getState().checkIns.length).toBe(0)
    expect(onCheck).not.toHaveBeenCalled()
  })
})

it('计数达标时进度操作区换成随笔，保留达标数值，撤销后恢复步进', () => {
  const habit = { ...counterHabit, targetValue: 250 }
  seed([habit])
  const view = renderRow(habit, vi.fn())
  const render = (done: boolean) =>
    act(() => {
      root!.render(
        <HabitRow habit={habit} done={done} streak={done ? 1 : 0} day={day} onCheck={vi.fn()} />
      )
    })
  expect(view.querySelector('.habit-reflection-summary')).toBeNull()
  clickButton(view, '+250 ml')
  render(true)
  expect(view.querySelector('.counter-track')).toBeNull()
  expect(view.querySelector('.habit-reflection-summary')).toBeTruthy()
  expect(view.textContent).toContain('250 / 250 ml')
  act(() => {
    useAppStore.getState().uncheckIn(habit.id, day)
  })
  render(false)
  expect(view.querySelector('.habit-reflection-summary')).toBeNull()
  expect(view.querySelector('.counter-track')).toBeTruthy()
  expect(view.querySelector('[aria-label="+250 ml"]')).toBeTruthy()
})
