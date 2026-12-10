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
