import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { expect, it, vi } from 'vitest'
import { useTodayKey } from './useTodayKey'

function Day() {
  return <output>{useTodayKey()}</output>
}

it('shares one date timer across consumers and refreshes all of them on window focus', () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  vi.useFakeTimers()
  vi.setSystemTime(new Date(2026, 11, 7, 23, 59))
  const element = document.createElement('div')
  const root = createRoot(element)
  try {
    act(() =>
      root.render(
        <>
          <Day />
          <Day />
        </>
      )
    )
    expect.soft(vi.getTimerCount()).toBe(1)
    const days = () =>
      Array.from(element.querySelectorAll('output'), (output) => output.textContent)
    expect(days()).toEqual(['2026-12-07', '2026-12-07'])

    vi.setSystemTime(new Date(2026, 11, 8))
    act(() => window.dispatchEvent(new Event('focus')))
    expect(days()).toEqual(['2026-12-08', '2026-12-08'])
  } finally {
    act(() => root.unmount())
    expect(vi.getTimerCount()).toBe(0)
    vi.useRealTimers()
    vi.unstubAllGlobals()
  }
})

it('本地午夜超时翻转日期（不依赖 focus 事件），卸载后计时器清理', () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  vi.useFakeTimers()
  vi.setSystemTime(new Date(2026, 11, 7, 23, 59, 30))
  const element = document.createElement('div')
  const root = createRoot(element)
  try {
    act(() => root.render(<Day />))
    expect(element.querySelector('output')?.textContent).toBe('2026-12-07')
    // 越过午夜：仅靠午夜超时即翻转，无需 focus/visibility 事件
    // （23:59:30 武装，超时 31s 到 00:00:01；advanceTimersByTime 同时推进时钟与定时器）
    act(() => {
      vi.advanceTimersByTime(31_000)
    })
    expect(new Date().getDate()).toBe(8)
    expect(element.querySelector('output')?.textContent).toBe('2026-12-08')
    // 非整点轮询：23:59 → 午夜前不应翻转到下一天之后又倒退之类的抖动；
    // 验证没有其他高频定时器存在（只有一个待决的午夜超时）
    expect(vi.getTimerCount()).toBe(1)
  } finally {
    act(() => root.unmount())
    expect(vi.getTimerCount()).toBe(0)
    vi.useRealTimers()
    vi.unstubAllGlobals()
  }
})
