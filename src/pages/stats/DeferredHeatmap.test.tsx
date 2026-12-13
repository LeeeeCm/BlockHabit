import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { StatsMetricsView } from './StatsMetricsView'
import { useAppStore } from '../../store/appStore'
import { getTranslation } from '../../i18n'
import type { CheckIn, Habit } from '../../types'

/**
 * D-20261213-007 / T-065：统计页热图屏外延后渲染。
 * 前 3 行立即渲染（保留 128px 占位槽），其余进入视口 1 槽内才挂载；
 * 一旦挂载不驱逐；占位可聚焦、聚焦即挂载并还焦点给当日格；无 IO 回退立即渲染。
 */
;(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const zh = getTranslation('zh')

function habit(id: string, name: string): Habit {
  return {
    id,
    name,
    frequency: { type: 'daily' },
    kind: 'instant',
    createdAt: '2026-01-01T00:00:00.000Z'
  }
}

type IOCallback = (entries: Array<{ isIntersecting: boolean; target: Element }>) => void

let ioInstances: Array<{ callback: IOCallback; elements: Set<Element>; disconnect: () => void }> =
  []

function stubIntersectionObserver() {
  ioInstances = []
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      callback: IOCallback
      elements = new Set<Element>()
      disconnected = false
      constructor(cb: IOCallback) {
        this.callback = cb
        ioInstances.push(this as never)
      }
      observe(el: Element) {
        this.elements.add(el)
      }
      unobserve(el: Element) {
        this.elements.delete(el)
      }
      disconnect() {
        this.disconnected = true
        this.elements.clear()
      }
      trigger(el: Element) {
        this.callback([{ isIntersecting: true, target: el }])
      }
    }
  )
}

function triggerAll() {
  for (const io of ioInstances) {
    for (const el of [...(io as unknown as { elements: Set<Element> }).elements]) {
      ;(io as unknown as { trigger: (e: Element) => void }).trigger(el)
    }
  }
}

let root: Root | null = null
let container: HTMLDivElement | null = null

const habits8 = Array.from({ length: 8 }, (_, i) => habit(`h${i}`, `习惯${i}`))

function seed() {
  useAppStore.setState({
    habits: habits8,
    checkIns: [],
    builds: [],
    activeBlueprintId: 'plant',
    completedBlueprintIds: [],
    settings: { theme: 'light', language: 'zh' },
    dayClaims: []
  })
}

function renderMetrics(habits = habits8, checkIns: CheckIn[] = []) {
  container = document.createElement('div')
  document.body.appendChild(container)
  root = createRoot(container)
  act(() => {
    root!.render(
      <StatsMetricsView
        t={zh}
        habits={habits}
        checkIns={checkIns}
        now={new Date()}
        today="2026-12-13"
        repairBricks={3}
        onRequestRepair={vi.fn()}
        onRefreshRepair={vi.fn()}
        onToast={vi.fn()}
      />
    )
  })
  return container
}

function dayCellCount(): number {
  return container!.querySelectorAll('[data-heatmap-day]').length
}

beforeEach(() => {
  // 只冻结 Date（定时器保持真实）：today 固定 2026-12-13，热图格子不随真实日期漂移
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date(2026, 11, 13, 12))
  stubIntersectionObserver()
  seed()
})

afterEach(() => {
  act(() => root?.unmount())
  container?.remove()
  root = null
  container = null
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

describe('统计热图屏外延后（D-20261213-007）', () => {
  it('8 行热图初始只渲染前 3 行（273 格），其余为可聚焦占位', () => {
    renderMetrics()
    expect(dayCellCount()).toBe(273)
    const placeholders = container!.querySelectorAll('[role="group"][tabindex="0"]')
    expect(placeholders.length).toBe(5)
    // 占位槽保留 128px 高度，避免滚动跳动
    const first = placeholders[0] as HTMLElement
    expect(first.parentElement?.style.minHeight).toBe('128px')
  })

  it('占位进入视口后挂载该行热图（+91 格），且不驱逐', () => {
    renderMetrics()
    expect(dayCellCount()).toBe(273)
    act(() => triggerAll())
    // 5 个延后行全部触发 → 8 × 91 = 728
    expect(dayCellCount()).toBe(728)
  })

  it('聚焦占位即挂载，焦点还给当日格（roving tabindex=0 的那格）', () => {
    renderMetrics()
    const placeholder = container!.querySelector('[role="group"][tabindex="0"]') as HTMLElement
    expect(placeholder).toBeTruthy()
    act(() => {
      placeholder.focus()
    })
    // 挂载后：焦点落到该行热图的当前日格
    const focused = document.activeElement as HTMLElement | null
    expect(focused?.getAttribute('data-heatmap-day')).toBeTruthy()
    expect(focused?.getAttribute('tabindex')).toBe('0')
  })

  it('延后行挂载后补签回调可达', () => {
    const onRequestRepair = vi.fn()
    container = document.createElement('div')
    document.body.appendChild(container)
    root = createRoot(container)
    act(() => {
      root!.render(
        <StatsMetricsView
          t={zh}
          habits={habits8}
          checkIns={[]}
          now={new Date()}
          today="2026-12-13"
          repairBricks={3}
          onRequestRepair={onRequestRepair}
          onRefreshRepair={vi.fn()}
          onToast={vi.fn()}
        />
      )
    })
    act(() => triggerAll())
    // 点击最后一行热图的某个可补签日（过去的空白天）
    const cells = [...container!.querySelectorAll<HTMLButtonElement>('[data-heatmap-day]')]
    // 取最近的过去可补签日（最老的格子超出 REPAIR_WINDOW_DAYS 窗口会走 toast 分支）
    const pastEmpty = cells
      .filter(
        (c) =>
          c.getAttribute('data-heatmap-day')! < '2026-12-13' &&
          c.getAttribute('aria-disabled') === 'false'
      )
      .pop()
    expect(pastEmpty).toBeTruthy()
    act(() => pastEmpty!.click())
    // 精确断言：补签目标是最后那一行延后挂载的习惯与被点击的日期
    const clickedKey = pastEmpty!.getAttribute('data-heatmap-day')!
    expect(onRequestRepair).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ date: clickedKey })
    )
    const calledWith = onRequestRepair.mock.calls[0][0] as { habitId: string; date: string }
    // 精确到最后一行延后挂载的习惯（habits8[7]），不是"任意一个已知 id"
    expect(calledWith.habitId).toBe(habits8[7].id)
    expect(calledWith.date).toBe(clickedKey)
  })

  it('卸载时断开所有 observer', () => {
    renderMetrics()
    const count = ioInstances.length
    expect(count).toBeGreaterThan(0)
    act(() => root?.unmount())
    root = null
    for (const io of ioInstances) {
      expect((io as unknown as { disconnected: boolean }).disconnected).toBe(true)
    }
  })

  it('无 IntersectionObserver 环境回退为立即渲染全部', () => {
    vi.stubGlobal('IntersectionObserver', undefined)
    renderMetrics()
    expect(dayCellCount()).toBe(728)
  })

  it('随笔列表不含已删除（墓碑）记录', () => {
    const h = habit('hx', '写日记')
    useAppStore.setState({
      habits: [h],
      checkIns: [
        {
          id: 'c-live',
          habitId: 'hx',
          date: '2026-12-10',
          at: '2026-12-10T08:00:00.000Z',
          note: '存活的随笔'
        },
        {
          id: 'c-dead',
          habitId: 'hx',
          date: '2026-12-11',
          at: '2026-12-11T08:00:00.000Z',
          note: '已删除的随笔',
          deletedAt: '2026-12-12T08:00:00.000Z'
        }
      ]
    })
    container = document.createElement('div')
    document.body.appendChild(container)
    root = createRoot(container)
    act(() => {
      root!.render(
        <StatsMetricsView
          t={zh}
          habits={[h]}
          checkIns={useAppStore.getState().checkIns}
          now={new Date()}
          today="2026-12-13"
          repairBricks={3}
          onRequestRepair={vi.fn()}
          onRefreshRepair={vi.fn()}
          onToast={vi.fn()}
        />
      )
    })
    expect(container!.textContent).toContain('存活的随笔')
    expect(container!.textContent).not.toContain('已删除的随笔')
  })
})
