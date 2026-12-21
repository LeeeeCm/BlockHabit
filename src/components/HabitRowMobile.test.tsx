import React, { act } from 'react'
import { readFileSync } from 'node:fs'
import { renderReact } from '../testSupport/react'
import { describe, it, expect, vi, beforeEach, afterEach, type MockInstance } from 'vitest'
import { HabitRow } from './HabitRow'
import type { Habit } from '../types'
import * as platform from '../platform'
import * as detectModule from '../platform/detect'
import { useAppStore } from '../store/appStore'
import { todayKey } from '../logic/dates'

function render(ui: React.ReactElement) {
  const mounted = renderReact(ui)
  const { container } = mounted
  return {
    ...mounted,
    getByRole: (role: string, name?: RegExp | string) => {
      const elements = container.querySelectorAll(role === 'button' ? 'button' : role)
      for (const el of elements) {
        if (!name) return el as HTMLElement
        const text = el.textContent ?? ''
        const title = el.getAttribute('title') ?? ''
        const ariaLabel = el.getAttribute('aria-label') ?? ''
        const target = `${text} ${title} ${ariaLabel}`
        if (typeof name === 'string' && target.includes(name)) return el as HTMLElement
        if (name instanceof RegExp && name.test(target)) return el as HTMLElement
      }
      throw new Error(`Element with role "${role}" and name "${name}" not found`)
    }
  }
}

describe('HabitRow Mobile interaction & touch feedback', () => {
  let hapticSpy: MockInstance

  const standardHabit: Habit = {
    id: 'h-daily',
    name: '晨间饮水',
    frequency: { type: 'daily' },
    kind: 'instant',
    createdAt: '2026-09-01T00:00:00Z'
  }

  const counterHabit: Habit = {
    id: 'h-counter',
    name: '每日喝水',
    frequency: { type: 'daily' },
    kind: 'counter',
    targetValue: 2000,
    unit: 'ml',
    step: 250,
    createdAt: '2026-09-01T00:00:00Z'
  }

  const focusHabit: Habit = {
    id: 'h-focus',
    name: '深度阅读',
    frequency: { type: 'daily' },
    kind: 'focus',
    targetMinutes: 25,
    createdAt: '2026-09-01T00:00:00Z'
  }

  beforeEach(() => {
    vi.restoreAllMocks()
    vi.spyOn(detectModule, 'detectPlatform').mockReturnValue('mobile')
    hapticSpy = vi.spyOn(platform, 'triggerHaptic').mockImplementation(() => {})
    useAppStore.setState({
      habits: [standardHabit, counterHabit, focusHabit],
      checkIns: [],
      builds: [],
      activeBlueprintId: 'plant',
      completedBlueprintIds: [],
      settings: { theme: 'light', language: 'zh' },
      dayClaims: []
    })
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('verifies mobile touch target sizing (all buttons have minimum touch size >= 44x44px or proper touch paddings)', () => {
    const { container, unmount } = render(
      <HabitRow
        habit={standardHabit}
        done={false}
        streak={2}
        day={todayKey()}
        onCheck={vi.fn()}
        onEdit={vi.fn()}
      />
    )

    const buttons = Array.from(container.querySelectorAll('button')) as HTMLButtonElement[]
    // D-20261213-002：pin/edit/delete 收进「更多」菜单，卡片本身只剩状态钮 + 更多钮
    expect(buttons.length).toBeGreaterThanOrEqual(2) // status, more

    // 「更多」按钮与菜单项尺寸由 mobile.css 的 44px 规则保证（jsdom 不应用 CSS），
    // 此处做源码断言 —— 截取各自选择器的第一个规则块校验
    const mobileCss = readFileSync('src/mobile.css', 'utf8')
    const firstBlockOf = (selector: string) =>
      (mobileCss.split(selector)[1] ?? '').split('}')[0] ?? ''
    const cardMoreBlock = firstBlockOf('.mobile-app-root .habit-card .card-more')
    const cardMoreHasMobileRule =
      cardMoreBlock.includes('width: 44px') && cardMoreBlock.includes('height: 44px')
    const menuItemBlock = firstBlockOf('.mobile-app-root .habit-card-menu-item')
    const menuItemHasMobileRule = menuItemBlock.includes('height: 44px')
    expect(cardMoreHasMobileRule).toBe(true)
    expect(menuItemHasMobileRule).toBe(true)

    // 打开「更多」菜单，让菜单项按钮一并接受触达检查
    const moreBtn = buttons.find((b) => b.classList.contains('card-more'))
    expect(moreBtn).toBeTruthy()
    act(() => moreBtn!.click())
    const allButtons = Array.from(container.querySelectorAll('button')) as HTMLButtonElement[]

    for (const btn of allButtons) {
      const minW = parseInt(btn.style.minWidth || btn.style.width || '0', 10)
      const minH = parseInt(btn.style.minHeight || btn.style.height || '0', 10)
      const hasProperDimension = minW >= 44 && minH >= 44
      const hasTouchPadding = btn.style.padding && btn.style.padding.includes('10px')
      const hasCssGuaranteedSize =
        (btn.classList.contains('card-more') && cardMoreHasMobileRule) ||
        (btn.classList.contains('habit-card-menu-item') && menuItemHasMobileRule)

      expect(hasProperDimension || hasTouchPadding || hasCssGuaranteedSize).toBe(true)
    }

    unmount()
  })

  it('verifies haptic feedback triggered on checkin click (triggerHaptic("medium"))', () => {
    const onCheck = vi.fn()
    const { container, unmount } = render(
      <HabitRow habit={standardHabit} done={false} streak={3} day={todayKey()} onCheck={onCheck} />
    )

    const statusBtn = container.querySelector('.status-btn') as HTMLButtonElement
    expect(statusBtn).toBeDefined()

    act(() => {
      statusBtn.click()
    })

    expect(hapticSpy).toHaveBeenCalledWith('medium')
    expect(onCheck).toHaveBeenCalled()
    unmount()
  })

  it('verifies counter step (+/-) buttons trigger haptic feedback', () => {
    const onCheck = vi.fn()
    const { getByRole, unmount } = render(
      <HabitRow habit={counterHabit} done={false} streak={0} day={todayKey()} onCheck={onCheck} />
    )

    const stepPlusBtn = getByRole('button', /\+250/)
    const stepMinusBtn = getByRole('button', /-250/)

    expect(stepPlusBtn).toBeDefined()
    expect(stepMinusBtn).toBeDefined()

    // Test + button
    act(() => {
      stepPlusBtn.click()
    })
    expect(hapticSpy).toHaveBeenCalledWith('light')

    hapticSpy.mockClear()

    // Test - button
    act(() => {
      stepMinusBtn.click()
    })
    expect(hapticSpy).toHaveBeenCalledWith('light')

    unmount()
  })

  it('完成卡片的撤销确认面板脱离卡片层叠上下文，取消后正常关闭', () => {
    const { container, unmount } = render(
      <HabitRow habit={standardHabit} done streak={1} day={todayKey()} />
    )
    try {
      act(() => container.querySelector<HTMLButtonElement>('.status-btn')!.click())
      const panel = container.querySelector('.sheet-panel')!
      expect(panel).not.toBeNull()
      expect(panel.closest('.habit-card')).toBeNull()
      act(() => panel.querySelector<HTMLButtonElement>('.btn.ghost')!.click())
      expect(container.querySelector('.sheet-panel')).toBeNull()
    } finally {
      unmount()
    }
  })

  it('verifies active press animation or CSS class', () => {
    const { container, unmount } = render(
      <HabitRow habit={standardHabit} done={false} streak={1} day={todayKey()} />
    )

    const card = container.querySelector('.habit-card') as HTMLElement
    expect(card).toBeDefined()
    expect(card.classList.contains('mobile')).toBe(true)

    unmount()
  })

  it('verifies focus habit timer trigger button meets mobile touch targets', () => {
    const { container, unmount } = render(
      <HabitRow habit={focusHabit} done={false} streak={0} day={todayKey()} />
    )

    const focusBtn = container.querySelector('.pill-action') as HTMLButtonElement
    expect(focusBtn).toBeDefined()
    const minW = parseInt(focusBtn.style.minWidth || '0', 10)
    const minH = parseInt(focusBtn.style.minHeight || '0', 10)
    expect(minW >= 44 && minH >= 44).toBe(true)
    expect(focusBtn.style.padding).toContain('10px')

    unmount()
  })

  it('verifies card click on mobile triggers checkin and haptic', () => {
    const onCheck = vi.fn()
    const { container, unmount } = render(
      <HabitRow habit={standardHabit} done={false} streak={1} day={todayKey()} onCheck={onCheck} />
    )

    const card = container.querySelector('.habit-card') as HTMLElement
    act(() => {
      card.click()
    })

    expect(hapticSpy).toHaveBeenCalledWith('medium')
    expect(onCheck).toHaveBeenCalled()

    unmount()
  })

  it('verifies desktop mode does not apply mobile class or oversized buttons', () => {
    vi.spyOn(detectModule, 'detectPlatform').mockReturnValue('desktop')
    const { container, unmount } = render(
      <HabitRow habit={standardHabit} done={false} streak={1} day={todayKey()} />
    )

    const card = container.querySelector('.habit-card') as HTMLElement
    expect(card.classList.contains('mobile')).toBe(false)

    const statusBtn = container.querySelector('.status-btn') as HTMLButtonElement
    expect(statusBtn.style.width).toBe('40px')
    expect(statusBtn.style.height).toBe('40px')
    expect(statusBtn.style.minWidth).toBe('')

    unmount()
  })
})
