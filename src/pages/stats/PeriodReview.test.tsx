import { act } from 'react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { useAppStore } from '../../store/appStore'
import { habitFixture } from '../../testSupport/fixtures'
import { renderReact } from '../../testSupport/react'
import { getTranslation } from '../../i18n'
import { PeriodReview } from './PeriodReview'

vi.mock('../../audio/sound', () => ({ playSnapSound: vi.fn() }))
const t = getTranslation('zh')
const update = vi.fn()
let view: ReturnType<typeof renderReact>

function mount(reminder?: { start: string; end: string }) {
  const habit = habitFixture('跑步', '2026-12-01', { reminder })
  useAppStore.setState({
    habits: [habit],
    updateHabit: update,
    settings: { language: 'zh', theme: 'light', eveningNudgeTime: '21:30' }
  })
  view = renderReact(<PeriodReview habits={[habit]} checks={[]} today="2026-12-17" />)
}
function button(label: string) {
  const target = Array.from(view.container.querySelectorAll('button')).find(
    (b) => b.textContent === label
  )
  expect(target).toBeTruthy()
  return target!
}
function wheel() {
  const cols = Array.from(view.container.querySelectorAll<HTMLElement>('[role="spinbutton"]'))
  expect(cols.map((c) => c.getAttribute('aria-label'))).toEqual([
    t.eveningNudge.pickerHour,
    t.eveningNudge.pickerMinute
  ])
  return cols
}
function step(col: HTMLElement, key: string) {
  act(() => {
    col.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }))
    vi.advanceTimersByTime(500)
  })
}
beforeEach(() => {
  vi.useFakeTimers()
})
afterEach(() => {
  view?.unmount()
  useAppStore.setState(useAppStore.getInitialState(), true)
  vi.useRealTimers()
  update.mockClear()
})

it('月报滚轮回显原时间，越过截止时间不能保存，确认只改该习惯', () => {
  mount({ start: '18:59', end: '19:00' })
  act(() => button(t.growth.month).click())
  const [hour, minute] = wheel()
  expect(hour.getAttribute('aria-valuenow')).toBe('18')
  expect(minute.getAttribute('aria-valuenow')).toBe('59')
  expect(button(t.growth.change).disabled).toBe(true)
  step(hour, 'ArrowDown')
  expect(hour.getAttribute('aria-valuenow')).toBe('19')
  expect(button(t.growth.change).disabled).toBe(true)
  step(hour, 'ArrowUp')
  step(minute, 'ArrowUp')
  expect(update).not.toHaveBeenCalled()
  act(() => button(t.growth.change).click())
  expect(update).toHaveBeenCalledExactlyOnceWith('跑步', {
    reminder: { start: '18:58', end: '19:00' }
  })
  expect(view.container.textContent).toContain(t.growth.saved('18:58'))
  expect(useAppStore.getState().settings.eveningNudgeTime).toBe('21:30')
})
it('周报同一组件默认 20:00，跳过不写入', () => {
  mount()
  const [hour, minute] = wheel()
  expect(hour.getAttribute('aria-valuenow')).toBe('20')
  expect(minute.getAttribute('aria-valuenow')).toBe('0')
  step(minute, 'ArrowDown')
  act(() => button(t.common.skip).click())
  expect(update).not.toHaveBeenCalled()
  expect(view.container.querySelector('[role="spinbutton"]')).toBeNull()
})
