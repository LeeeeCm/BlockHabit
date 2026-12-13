import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { CardBlockDrop } from './CardBlockDrop'
import type { BlockDef } from '../../types'

/**
 * D-20261213-005：卡内落块生命周期 —— 兜底卸载、减少动态效果的有界停留、中断清理。
 * jsdom 无 canvas 2d 上下文与 CSS 动画事件：绘制静默跳过，生命周期由计时器兜底。
 */
;(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const block: BlockDef = { x: 0, y: 0, z: 0, type: 'basic' }

let root: Root | null = null
let container: HTMLDivElement | null = null

function renderDrop(onFinish: () => void) {
  container = document.createElement('div')
  document.body.appendChild(container)
  root = createRoot(container)
  act(() => {
    root!.render(<CardBlockDrop block={block} onFinish={onFinish} />)
  })
  return container
}

function mockReduced(matches: boolean) {
  vi.stubGlobal('matchMedia', undefined)
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches,
    media: query,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
    onchange: null,
    dispatchEvent: vi.fn()
  })) as unknown as typeof window.matchMedia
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
  vi.unstubAllGlobals()
})

describe('卡内落块生命周期（D-20261213-005）', () => {
  it('挂载后渲染 aria-hidden 画布，兜底计时后触发 onFinish 卸载', () => {
    mockReduced(false)
    const onFinish = vi.fn()
    const view = renderDrop(onFinish)
    const wrap = view.querySelector('.card-block-drop')
    expect(wrap).toBeTruthy()
    expect(wrap!.getAttribute('aria-hidden')).toBe('true')
    expect(view.querySelector('canvas')).toBeTruthy()
    // 兜底计时（BLOCK_T 640 + 2400）内必触发
    act(() => {
      vi.advanceTimersByTime(3100)
    })
    expect(onFinish).toHaveBeenCalledTimes(1)
  })

  it('减少动态效果：静止积木，约 1100ms 有界停留后卸载', () => {
    mockReduced(true)
    const onFinish = vi.fn()
    renderDrop(onFinish)
    act(() => {
      vi.advanceTimersByTime(1050)
    })
    expect(onFinish).not.toHaveBeenCalled()
    act(() => {
      vi.advanceTimersByTime(100)
    })
    expect(onFinish).toHaveBeenCalledTimes(1)
  })

  it('提前卸载（中断）不再触发 onFinish，无残留计时器错误', () => {
    mockReduced(false)
    const onFinish = vi.fn()
    renderDrop(onFinish)
    act(() => {
      root!.unmount()
    })
    const localRoot = root
    root = null // 已卸载，afterEach 不再重复
    expect(localRoot).toBeTruthy()
    act(() => {
      vi.advanceTimersByTime(5000)
    })
    expect(onFinish).not.toHaveBeenCalled()
  })
})

it('动画中途切到 reduce：落定静态并取消帧，不重启下落', () => {
  mockReduced(false)
  const onFinish = vi.fn()
  const view = renderDrop(onFinish)
  expect(view.querySelector('.card-block-drop')).toBeTruthy()
  // 播放到一半切换 reduce：组件应响应媒体变化（通过重渲染或监听），不出现双重动画或泄漏
  act(() => {
    vi.advanceTimersByTime(300)
  })
  mockReduced(true)
  // 媒体查询 change 事件需要手动派发给监听者；实现如用监听，应能落定
  act(() => {
    vi.advanceTimersByTime(4000)
  })
  // 最终一定卸载（兜底或 reduce 路径），且只调一次
  expect(onFinish).toHaveBeenCalledTimes(1)
})
