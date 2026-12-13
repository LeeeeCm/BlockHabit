import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, describe, expect, it, vi } from 'vitest'
import Today from './Today'
import { useAppStore } from '../store/appStore'
import type { Habit } from '../types'

/**
 * 承接原 todayBrief 测试保留的口径语义（D-20261213-002 删除简报后不得丢失）：
 * 组内置顶优先的排列顺序、分类过滤下的计数口径。
 */
vi.mock('../render/BuildScene', () => ({
  BuildScene: () => <div data-testid="build-scene-stub" />
}))

;(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

function habit(id: string, name: string, extra: Partial<Habit> = {}): Habit {
  return {
    id,
    name,
    frequency: { type: 'daily' },
    kind: 'instant',
    createdAt: '2026-09-01T00:00:00.000Z',
    ...extra
  }
}

let root: Root | null = null
let container: HTMLDivElement | null = null

function seed(habits: Habit[]) {
  useAppStore.setState({
    habits,
    checkIns: [],
    builds: [],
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

afterEach(() => {
  act(() => root?.unmount())
  container?.remove()
  root = null
  container = null
})

describe('今日列表顺序与分类口径（承 todayBrief 语义）', () => {
  it('同组内置顶习惯排在最前，其余保持原顺序', () => {
    seed([
      habit('h1', '甲'),
      habit('h2', '乙', { pinned: true }),
      habit('h3', '丙'),
      habit('h4', '丁', { pinned: true })
    ])
    const view = renderToday()
    const names = [...view.querySelectorAll('.habit-card')].map((el) => {
      const titleEl = el.querySelector('[style*="fs-title"]')
      return titleEl?.textContent ?? ''
    })
    // 两个置顶在前（相对顺序保持），其余按原顺序
    expect(names[0]).toContain('乙')
    expect(names[1]).toContain('丁')
    expect(names[2]).toContain('甲')
    expect(names[3]).toContain('丙')
  })

  it('分类过滤后只列该分类，分类胶囊计数只算今日应做', () => {
    seed([
      habit('h1', '甲', { category: '学习' }),
      habit('h2', '乙', { category: '学习' }),
      habit('h3', '丙', { category: '运动' })
    ])
    const view = renderToday()
    // 胶囊计数
    expect(view.textContent).toContain('学习')
    expect(view.textContent).toContain('运动')
    const chip = [...view.querySelectorAll('button')].find((b) =>
      (b.textContent ?? '').includes('学习')
    ) as HTMLButtonElement | undefined
    expect(chip).toBeTruthy()
    expect(chip!.textContent).toContain('2')
    act(() => chip!.click())
    const names = [...view.querySelectorAll('.habit-card')].map(
      (el) => el.querySelector('[style*="fs-title"]')?.textContent ?? ''
    )
    expect(names.length).toBe(2)
    expect(names.join()).toContain('甲')
    expect(names.join()).toContain('乙')
    expect(names.join()).not.toContain('丙')
  })
})

describe('提醒聚焦与分类过滤（D-20261213-002 二轮澄清）', () => {
  it('提醒目标被分类过滤排除时：先清过滤，目标可见后聚焦且只消费一次', () => {
    seed([habit('h1', '甲', { category: '学习' }), habit('h2', '乙', { category: '运动' })])
    const scrollSpy = vi.fn()
    Element.prototype.scrollIntoView = scrollSpy

    container = document.createElement('div')
    document.body.appendChild(container)
    root = createRoot(container)
    const onFocusConsumed = vi.fn()
    // 初始无聚焦请求（否则会立即消费掉）
    act(() => {
      root!.render(<Today onFocusConsumed={onFocusConsumed} />)
    })

    // 先选中「学习」分类过滤（h2 被排除）
    const chip = [...container.querySelectorAll('button')].find((b) =>
      (b.textContent ?? '').includes('学习')
    ) as HTMLButtonElement
    act(() => chip.click())
    expect(container.querySelector('#habit-h2')).toBeFalsy()
    expect(onFocusConsumed).not.toHaveBeenCalled()
    scrollSpy.mockClear()

    // 重新下发聚焦请求（模拟用户点提醒跳转时已有过滤）：重渲染换 props
    act(() => {
      root!.render(<Today focusHabitId="h2" onFocusConsumed={onFocusConsumed} />)
    })
    // 过滤被清除 → h2 重新可见，随后聚焦并消费
    expect(container.querySelector('#habit-h2')).toBeTruthy()
    expect(scrollSpy).toHaveBeenCalled()
    expect(onFocusConsumed).toHaveBeenCalledTimes(1)
    // 高亮脉冲落在目标卡上
    expect(container.querySelector('#habit-h2')!.className).toContain('habit-focus-flash')
  })
})
