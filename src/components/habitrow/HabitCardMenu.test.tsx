import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { HabitRow } from '../HabitRow'
import type { Habit } from '../../types'
import { useAppStore } from '../../store/appStore'
import { todayKey } from '../../logic/dates'

/**
 * D-20261213-002：卡片「更多」菜单键盘行为。
 * Enter/空格打开聚焦首项；↑↓ 循环；Home/End 跳首尾；Esc 关闭焦点还回按钮；
 * 激活菜单项不得穿透成卡片打卡。
 */
;(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const habit: Habit = {
  id: 'h-menu',
  name: '健身',
  frequency: { type: 'daily' },
  kind: 'instant',
  createdAt: '2026-09-01T00:00:00.000Z'
}

let root: Root | null = null
let container: HTMLDivElement | null = null

beforeEach(() => {
  useAppStore.setState({
    habits: [habit],
    checkIns: [],
    builds: [],
    activeBlueprintId: 'plant',
    completedBlueprintIds: [],
    settings: { theme: 'light', language: 'zh' },
    dayClaims: []
  })
  container = document.createElement('div')
  document.body.appendChild(container)
  root = createRoot(container)
  act(() => {
    root!.render(
      <HabitRow
        habit={habit}
        done={false}
        streak={0}
        day={todayKey()}
        onCheck={vi.fn()}
        onEdit={vi.fn()}
      />
    )
  })
})

afterEach(() => {
  act(() => root?.unmount())
  container?.remove()
  root = null
  container = null
})

function moreBtn(): HTMLButtonElement {
  return container!.querySelector('.card-more') as HTMLButtonElement
}
function items(): HTMLElement[] {
  return [...container!.querySelectorAll<HTMLElement>('[role="menuitem"]')]
}
function key(el: HTMLElement, k: string) {
  act(() => {
    el.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }))
  })
}
function openMenu() {
  act(() => moreBtn().click())
}

describe('卡片「更多」菜单键盘（D-20261213-002）', () => {
  it('打开后焦点落在首项，且 preventScroll 不报错', () => {
    openMenu()
    expect(items().length).toBe(4)
    expect(document.activeElement).toBe(items()[0])
  })

  it('ArrowDown/ArrowUp 循环移动', () => {
    openMenu()
    key(items()[0], 'ArrowDown')
    expect(document.activeElement).toBe(items()[1])
    key(items()[1], 'ArrowUp')
    expect(document.activeElement).toBe(items()[0])
    // 从首项再向上 → 环绕到末项
    key(items()[0], 'ArrowUp')
    expect(document.activeElement).toBe(items()[3])
    // 末项向下 → 环绕回首项
    key(items()[3], 'ArrowDown')
    expect(document.activeElement).toBe(items()[0])
  })

  it('Home/End 跳首尾', () => {
    openMenu()
    key(items()[0], 'End')
    expect(document.activeElement).toBe(items()[3])
    key(items()[3], 'Home')
    expect(document.activeElement).toBe(items()[0])
  })

  it('Esc 关闭菜单且焦点还回「更多」按钮', () => {
    openMenu()
    key(items()[0], 'Escape')
    expect(container!.querySelector('[role="menu"]')).toBeFalsy()
    expect(document.activeElement).toBe(moreBtn())
  })

  it('激活「置顶」只置顶、不触发卡片打卡', () => {
    openMenu()
    act(() => (items()[0] as HTMLButtonElement).click())
    expect(useAppStore.getState().habits[0].pinned).toBe(true)
    expect(useAppStore.getState().checkIns.length).toBe(0)
    expect(useAppStore.getState().builds.length).toBe(0)
  })

  it('菜单打开期间任意操作不得穿透成打卡', () => {
    openMenu()
    key(items()[0], 'ArrowDown')
    expect(useAppStore.getState().checkIns.length).toBe(0)
  })
})
