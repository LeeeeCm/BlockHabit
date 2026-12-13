import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import Today from './Today'
import { useAppStore } from '../store/appStore'
import type { Habit } from '../types'

/**
 * D-20261213-002 二轮澄清：从「更多」菜单进入编辑对话框，桌面端初始焦点在名称输入框；
 * Esc 关闭后焦点还给触发菜单的按钮（浏览器实测曾落到 BODY）。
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

beforeEach(() => {
  vi.useFakeTimers()
  useAppStore.setState({
    habits: [habit('h1', '喝水')],
    checkIns: [],
    builds: [],
    activeBlueprintId: 'plant',
    completedBlueprintIds: [],
    settings: { ...useAppStore.getState().settings, language: 'zh', theme: 'light' },
    dayClaims: [],
    deletedDayClaims: [],
    showcasePlacements: []
  })
})

afterEach(() => {
  act(() => root?.unmount())
  container?.remove()
  root = null
  container = null
  vi.useRealTimers()
})

describe('编辑对话框焦点归还（D-20261213-002 二轮）', () => {
  it('更多 → 编辑：初始焦点在名称输入框；Esc 后焦点回到触发菜单的按钮', () => {
    container = document.createElement('div')
    document.body.appendChild(container)
    root = createRoot(container)
    act(() => {
      root!.render(<Today />)
    })

    // 打开「更多」菜单
    const moreBtn = container.querySelector<HTMLButtonElement>('#habit-h1 .card-more')!
    expect(moreBtn).toBeTruthy()
    act(() => moreBtn.click())

    // 点「编辑」菜单项
    const editItem = [...container.querySelectorAll<HTMLButtonElement>('[role="menuitem"]')].find(
      (b) => b.textContent?.includes('编辑')
    )
    expect(editItem).toBeTruthy()
    act(() => editItem!.click())

    // 桌面端：名称输入框获得初始焦点（useDialogA11y initialFocusRef）
    const nameInput = document.querySelector<HTMLInputElement>('.dialog input[type="text"]')
    expect(nameInput).toBeTruthy()
    expect(document.activeElement).toBe(nameInput)

    // Esc 关闭 → 焦点还给触发菜单的按钮，而不是 BODY
    act(() => {
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    })
    expect(document.querySelector('.dialog')).toBeFalsy()
    expect(document.activeElement).toBe(moreBtn)
  })
})
