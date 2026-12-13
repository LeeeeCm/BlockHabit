import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import Today from './Today'
import { useAppStore } from '../store/appStore'
import { getBlueprint } from '../logic/blueprints'
import { getBlueprintName, getTranslation } from '../i18n'
import type { Habit } from '../types'
import { addDays, dateKey } from '../logic/dates'

/**
 * D-20261213-005：日常打卡改为卡内短促落块。
 * 第一块（index 0）与落成保留完整弹窗；其余打卡不弹窗、不抢焦点、卡内反馈；
 * 撤销清除卡内反馈；落成弹窗按快照蓝图渲染（不串到下一蓝图）。
 */
vi.mock('../render/BuildScene', () => ({
  BuildScene: () => <div data-testid="build-scene-stub" />
}))

;(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

function habit(id: string, name: string): Habit {
  return {
    id,
    name,
    frequency: { type: 'daily' },
    kind: 'instant',
    createdAt: '2026-09-01T00:00:00.000Z'
  }
}

let root: Root | null = null
let container: HTMLDivElement | null = null

function seed(
  habits: Habit[],
  builds: Array<{ id: string; blueprintId: string; index: number }> = []
) {
  useAppStore.setState({
    habits,
    checkIns: [],
    builds: builds.map((b) => ({
      ...b,
      placedAt: new Date().toISOString(),
      fromHabitId: 'h1',
      bonus: false
    })),
    activeBlueprintId: 'plant',
    completedBlueprintIds: [],
    settings: { ...useAppStore.getState().settings, language: 'zh', theme: 'light' },
    dayClaims: [],
    deletedDayClaims: [],
    showcasePlacements: []
  })
}

function renderToday() {
  container = document.createElement('div')
  document.body.appendChild(container)
  root = createRoot(container)
  act(() => {
    root!.render(<Today />)
  })
  return container
}

function statusBtnOf(view: HTMLElement, id: string): HTMLButtonElement {
  const btn = view.querySelector(`#habit-${id} .status-btn`) as HTMLButtonElement | null
  if (!btn) throw new Error(`status btn not found: ${id}`)
  return btn
}

function closeModal(view: HTMLElement) {
  const skip = [...view.querySelectorAll('button')].find((b) => b.textContent?.includes('跳过')) as
    HTMLButtonElement | undefined
  expect(skip).toBeTruthy()
  act(() => skip!.click())
  act(() => {
    vi.advanceTimersByTime(300)
  })
}

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  act(() => root?.unmount())
  container?.remove()
  root = null
  container = null
  vi.useRealTimers()
})

describe('今日页分级落块（D-20261213-005）', () => {
  it('第一块出完整弹窗；关掉后第二块只走卡内反馈、无弹窗、不抢焦点', () => {
    seed([habit('h1', '喝水'), habit('h2', '阅读'), habit('h3', '走动')])
    const view = renderToday()

    // 第一块：完整弹窗
    act(() => statusBtnOf(view, 'h1').click())
    expect(view.querySelector('.drop-overlay')).toBeTruthy()

    closeModal(view)
    expect(view.querySelector('.drop-overlay')).toBeFalsy()

    // 第二块：无弹窗，卡内落块反馈
    act(() => statusBtnOf(view, 'h2').click())
    act(() => {
      vi.advanceTimersByTime(50)
    })
    expect(view.querySelector('.drop-overlay')).toBeFalsy()
    const card2 = view.querySelector('#habit-h2')!
    expect(card2.querySelector('.card-block-drop')).toBeTruthy()
    // 无障碍朗读文本
    expect(card2.textContent).toContain('+1 积木')
    // 不抢焦点：没有输入框被聚焦
    expect(document.activeElement?.tagName).not.toBe('INPUT')

    // 两条记录两块积木
    expect(useAppStore.getState().checkIns.filter((c) => !c.deletedAt).length).toBe(2)
    expect(useAppStore.getState().builds.length).toBe(2)
  })

  it('撤销清除卡内落块反馈', () => {
    seed([habit('h1', '喝水'), habit('h2', '阅读')])
    const view = renderToday()
    act(() => statusBtnOf(view, 'h1').click())
    closeModal(view)
    act(() => statusBtnOf(view, 'h2').click())
    const card2 = view.querySelector('#habit-h2')!
    expect(card2.querySelector('.card-block-drop')).toBeTruthy()

    // 撤销 h2：状态钮 → 确认撤销
    act(() => statusBtnOf(view, 'h2').click())
    const confirm = [...document.querySelectorAll('button')].find((b) =>
      b.textContent?.includes('撤销打卡')
    ) as HTMLButtonElement | undefined
    expect(confirm).toBeTruthy()
    act(() => confirm!.click())
    expect(view.querySelector('#habit-h2 .card-block-drop')).toBeFalsy()
  })

  it('落成弹窗按快照蓝图渲染：plant 落成后弹窗仍是 plant 而非下一蓝图', () => {
    const plant = getBlueprint('plant')
    const total = plant.blocks.length
    const builds = Array.from({ length: total - 1 }, (_, i) => ({
      id: `b${i}`,
      blueprintId: 'plant',
      index: i
    }))
    seed([habit('h1', '喝水')], builds)
    const view = renderToday()
    act(() => statusBtnOf(view, 'h1').click())

    const overlay = view.querySelector('.drop-overlay')
    expect(overlay).toBeTruthy()
    const plantName = getBlueprintName('plant', 'zh')
    expect(overlay!.textContent).toContain(plantName)
    expect(overlay!.textContent).toContain('落成')
    // 落成了 plant：active 已切换到下一蓝图，但弹窗绝不能渲染下一蓝图的名字
    const state = useAppStore.getState()
    expect(state.completedBlueprintIds).toContain('plant')
    const nextName = getBlueprintName(state.activeBlueprintId, 'zh')
    if (nextName !== plantName) {
      expect(overlay!.textContent).not.toContain(`「${nextName}」落成`)
    }
  })
})

describe('量化达标与随笔入口（D-20261213-007 复核）', () => {
  it('量化习惯步进到目标：卡内反馈、完成后步进按钮消失、随笔按钮可用、状态钮可撤销', async () => {
    const { useAppStore } = await import('../store/appStore')
    const counterHabit = {
      id: 'hc',
      name: '喝水',
      frequency: { type: 'daily' },
      kind: 'counter',
      targetValue: 500,
      step: 250,
      unit: 'ml',
      createdAt: '2026-09-01T00:00:00.000Z'
    } as const
    useAppStore.setState({
      habits: [counterHabit as never],
      checkIns: [],
      builds: [],
      activeBlueprintId: 'plant',
      completedBlueprintIds: [],
      settings: { ...useAppStore.getState().settings, language: 'zh', theme: 'light' },
      dayClaims: [],
      deletedDayClaims: [],
      showcasePlacements: []
    })
    const view = renderToday()
    const stepUp = () =>
      [...view.querySelectorAll('#habit-hc button')].find((b) =>
        b.textContent?.includes('+250')
      ) as HTMLButtonElement
    expect(stepUp()).toBeTruthy()

    // 第一次 +250（未达标）：无弹窗无卡内落块
    act(() => stepUp().click())
    expect(view.querySelector('.drop-overlay')).toBeFalsy()
    expect(view.querySelector('#habit-hc .card-block-drop')).toBeFalsy()

    // 第二次 +250 达标：首块 → 里程碑弹窗（index 0）
    act(() => stepUp().click())
    expect(view.querySelector('.drop-overlay')).toBeTruthy()
    closeModal(view)

    // 完成后 ±250 步进按钮消失
    expect(
      [...view.querySelectorAll('#habit-hc button')].some((b) => b.textContent?.includes('+250'))
    ).toBe(false)

    // 随笔入口存在且是原生 button（按占位文案精确定位，不碰状态钮等其他带 title 的元素）
    const placeholder = getTranslation('zh').today.addReflectionPlaceholder
    const noteEntry = [...view.querySelectorAll('#habit-hc button')].find((b) =>
      b.textContent?.includes(placeholder)
    ) as HTMLButtonElement | undefined
    expect(noteEntry).toBeTruthy()
    // 点击后进入编辑态：出现随笔输入框
    act(() => noteEntry!.click())
    expect(view.querySelector('#habit-hc .micro-note-input')).toBeTruthy()

    // 状态钮可撤销
    act(() => statusBtnOf(view, 'hc').click())
    const confirm = [...document.querySelectorAll('button')].find((b) =>
      b.textContent?.includes('撤销打卡')
    ) as HTMLButtonElement | undefined
    expect(confirm).toBeTruthy()
    act(() => confirm!.click())
    expect(
      useAppStore.getState().checkIns.filter((c) => c.habitId === 'hc' && !c.deletedAt).length
    ).toBe(0)
  })
})

describe('连击文案按真实值与单位（D-20261213-008）', () => {
  function seedWithHistory(
    habits: Habit[],
    checkIns: Array<Partial<import('../types').CheckIn>>,
    lang: 'zh' | 'en' = 'zh'
  ) {
    useAppStore.setState({
      habits,
      checkIns: checkIns.map((c, i) => ({
        id: `h${i}`,
        habitId: c.habitId!,
        date: c.date!,
        at: `${c.date}T09:00:00.000Z`,
        ...c
      })) as never[],
      builds: [],
      activeBlueprintId: 'plant',
      completedBlueprintIds: [],
      settings: { ...useAppStore.getState().settings, language: lang, theme: 'light' },
      dayClaims: [],
      deletedDayClaims: [],
      showcasePlacements: []
    })
  }

  function closeModalIfAny(view: HTMLElement) {
    const skip = [...view.querySelectorAll('button')].find((b) =>
      b.textContent?.match(/跳过|Skip/)
    ) as HTMLButtonElement | undefined
    if (skip) {
      act(() => skip.click())
      act(() => {
        vi.advanceTimersByTime(300)
      })
    }
  }

  it('每日习惯 13 天历史 + 今日打卡：toast「连击 14 天」、卡片「连续 14 天」、bonus 为真', () => {
    // 固定本地日期 2026-12-13 正午（周日）
    vi.setSystemTime(new Date(2026, 11, 13, 12))
    const h1: Habit = {
      id: 'h1',
      name: '喝水',
      frequency: { type: 'daily' },
      kind: 'instant',
      createdAt: '2026-09-01T00:00:00.000Z'
    }
    const prior = Array.from({ length: 13 }, (_, i) => ({
      habitId: 'h1',
      date: dateKey(addDays(new Date(2026, 11, 13, 12), -(i + 1)))
    }))
    seedWithHistory([h1], prior)
    const view = renderToday()
    act(() => statusBtnOf(view, 'h1').click())
    closeModalIfAny(view)
    // toast 用结算后的真实连胜数（不是写死的 7）
    const toast = document.querySelector('.toast')
    expect(toast?.textContent).toContain('连击 14 天')
    // 卡片 meta 行同样 14 天
    expect(view.querySelector('#habit-h1')!.textContent).toContain('连续 14 天')
    // 14 % 7 === 0 → bonus 块
    const last = useAppStore
      .getState()
      .checkIns.filter((c) => !c.deletedAt)
      .pop()
    expect(last?.bonus).toBe(true)
    const res = useAppStore.getState().builds
    expect(res.length).toBeGreaterThan(0)
  })

  it('周频习惯 6 周历史 + 今日打卡：toast「连击 7 周」、卡片「连续 7 周」（单位是周不是天）', () => {
    vi.setSystemTime(new Date(2026, 11, 13, 12))
    const hw: Habit = {
      id: 'hw',
      name: '周跑',
      frequency: { type: 'weekly', times: 1 },
      kind: 'instant',
      createdAt: '2026-09-01T00:00:00.000Z'
    }
    // 过去 6 周每周一次（每周日打卡）
    const prior = Array.from({ length: 6 }, (_, i) => ({
      habitId: 'hw',
      date: dateKey(addDays(new Date(2026, 11, 13, 12), -(i + 1) * 7))
    }))
    seedWithHistory([hw], prior)
    const view = renderToday()
    act(() => statusBtnOf(view, 'hw').click())
    closeModalIfAny(view)
    const toast = document.querySelector('.toast')
    expect(toast?.textContent).toContain('连击 7 周')
    expect(toast?.textContent).not.toContain('7 天')
    expect(view.querySelector('#habit-hw')!.textContent).toContain('连续 7 周')
    expect(view.querySelector('#habit-hw')!.textContent).not.toContain('连续 7 天')
  })

  it('英文输出：daily 14-day streak', () => {
    vi.setSystemTime(new Date(2026, 11, 13, 12))
    const h1: Habit = {
      id: 'h1',
      name: 'Water',
      frequency: { type: 'daily' },
      kind: 'instant',
      createdAt: '2026-09-01T00:00:00.000Z'
    }
    const prior = Array.from({ length: 13 }, (_, i) => ({
      habitId: 'h1',
      date: dateKey(addDays(new Date(2026, 11, 13, 12), -(i + 1)))
    }))
    seedWithHistory([h1], prior, 'en')
    const view = renderToday()
    act(() => statusBtnOf(view, 'h1').click())
    closeModalIfAny(view)
    const toast = document.querySelector('.toast')
    expect(toast?.textContent).toContain('14-day streak')
    expect(view.querySelector('#habit-h1')!.textContent).toContain('14-day streak')
  })

  it('周一和周三完成每周两次时，不能把周二当作断卡多加一周', () => {
    const now = new Date(2026, 11, 9, 12)
    vi.setSystemTime(now)
    const hw: Habit = { ...habit('hw', '周跑'), frequency: { type: 'weekly', times: 2 } }
    const prior = Array.from({ length: 6 }, (_, i) =>
      [0, 2].map((n) => ({ habitId: 'hw', date: dateKey(addDays(now, -7 * (i + 1) - n)) }))
    ).flat()
    prior.push({ habitId: 'hw', date: dateKey(addDays(now, -2)) })
    seedWithHistory([hw], prior)
    const view = renderToday()
    act(() => statusBtnOf(view, 'hw').click())
    closeModalIfAny(view)
    expect(document.querySelector('.toast')?.textContent).toContain('连击 7 周')
    const card = view.querySelector('#habit-hw')!.textContent
    expect(card).toContain('连续 7 周')
    expect(card).not.toContain('昨日休整')
  })
})
