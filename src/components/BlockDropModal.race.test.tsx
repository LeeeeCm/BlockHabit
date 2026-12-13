import { act, useEffect, useRef, useState } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { TodayOverlays } from '../pages/today/TodayOverlays'
import type { DropModalState } from '../pages/today/todayUtils'
import { getBlueprint } from '../logic/blueprints'
import { useAppStore } from '../store/appStore'
import { todayKey } from '../logic/dates'

/**
 * D-20261213-001：落块弹窗只关自己。
 * 回归场景：Esc/跳过关掉第一个弹窗后 80ms 内完成第二项 ——
 * 第二个弹窗必须以新身份重新挂载，不被第一个的 240ms 退场计时器带走。
 */
vi.mock('../render/BuildScene', () => ({
  BuildScene: () => <div data-testid="build-scene-stub" />
}))

;(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const blueprint = getBlueprint('plant')
const DAY = todayKey()

/** 与 Today 同口径的宿主：关闭回调携带身份，只在身份一致时清除 */
function Harness({ modal }: { modal: DropModalState | null }) {
  const [current, setCurrent] = useState<DropModalState | null>(modal)
  const curRef = useRef<DropModalState | null>(null)
  curRef.current = current
  useEffect(() => setCurrent(modal), [modal])
  function handleClose(id: number) {
    if (curRef.current?.id !== id) return
    setCurrent(null)
  }
  return (
    <TodayOverlays
      dialogOpen={false}
      editing={null}
      toast={null}
      blueprint={blueprint}
      dropModal={current}
      onCloseDialog={() => undefined}
      onEngraved={() => undefined}
      onCloseDropModal={handleClose}
    />
  )
}

let root: Root | null = null
let container: HTMLDivElement | null = null

function renderHarness(modal: DropModalState | null) {
  container = document.createElement('div')
  document.body.appendChild(container)
  root = createRoot(container)
  act(() => {
    root!.render(<Harness modal={modal} />)
  })
  return container
}

function rerender(modal: DropModalState | null) {
  act(() => {
    root!.render(<Harness modal={modal} />)
  })
  // useEffect 同步刷一遍，模拟下一轮提交
  act(() => {})
}

function modalA(): DropModalState {
  return { id: 1, habitName: '习惯甲', placedCount: 1, complete: false, checkInId: 'c-A' }
}
function modalB(): DropModalState {
  return { id: 2, habitName: '习惯乙', placedCount: 2, complete: false, checkInId: 'c-B' }
}

beforeEach(() => {
  vi.useFakeTimers()
  useAppStore.setState({
    habits: [],
    checkIns: [
      { id: 'c-A', habitId: 'h1', date: DAY, at: new Date().toISOString() },
      { id: 'c-B', habitId: 'h2', date: DAY, at: new Date().toISOString() }
    ],
    builds: [],
    activeBlueprintId: 'plant',
    completedBlueprintIds: [],
    settings: { theme: 'light', language: 'zh' },
    dayClaims: []
  })
})

afterEach(() => {
  act(() => root?.unmount())
  container?.remove()
  root = null
  container = null
  vi.useRealTimers()
})

describe('落块弹窗竞态（D-20261213-001）', () => {
  it('关掉 A 后 80ms 内出现 B：1000ms 后 B 仍挂载、非退场态', () => {
    const view = renderHarness(modalA())
    // 点「跳过」触发 A 的 240ms 退场计时
    const skip = [...view.querySelectorAll('button')].find((b) =>
      b.textContent?.includes('跳过')
    ) as HTMLButtonElement
    expect(skip).toBeTruthy()
    act(() => skip.click())
    expect(view.querySelector('.drop-overlay')?.className).toContain('closing')

    // 80ms 内第二项完成：弹窗换成 B（不同 id → 重新挂载）
    act(() => {
      vi.advanceTimersByTime(80)
    })
    rerender(modalB())

    // 越过 A 的 240ms 退场计时与更多时间：B 不能被带走
    act(() => {
      vi.advanceTimersByTime(1000)
    })
    const overlay = view.querySelector('.drop-overlay')
    expect(overlay).toBeTruthy()
    expect(overlay!.className).not.toContain('closing')
    expect(view.textContent).toContain('习惯乙')
  })

  it('B 的镌刻写入 B 的 checkInId', () => {
    const view = renderHarness(modalA())
    const skip = [...view.querySelectorAll('button')].find((b) =>
      b.textContent?.includes('跳过')
    ) as HTMLButtonElement
    act(() => skip.click())
    act(() => {
      vi.advanceTimersByTime(80)
    })
    rerender(modalB())
    act(() => {
      vi.advanceTimersByTime(300)
    })

    // 在 B 的镌刻输入框里写随笔并提交
    const input = view.querySelector<HTMLInputElement>('.drop-engrave-input')
    expect(input).toBeTruthy()
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set
    act(() => {
      setter?.call(input!, '给乙的随笔')
      input!.dispatchEvent(new Event('input', { bubbles: true }))
    })
    const submit = [...view.querySelectorAll('button')].find(
      (b) => b.className.includes('primary') && !b.disabled
    ) as HTMLButtonElement
    expect(submit).toBeTruthy()
    act(() => submit.click())

    const a = useAppStore.getState().checkIns.find((c) => c.id === 'c-A')
    const b = useAppStore.getState().checkIns.find((c) => c.id === 'c-B')
    expect(b?.note).toBe('给乙的随笔')
    expect(a?.note).toBeUndefined()
  })
})
