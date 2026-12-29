import { act } from 'react'
import { afterEach, beforeEach, it, expect, vi } from 'vitest'
import { renderReact } from '../testSupport/react'
import { habitFixture } from '../testSupport/fixtures'
import { useAppStore } from '../store/appStore'
import { useReminderStore } from '../store/reminderStore'
import { notify } from '../platform/notify'
import { playReminderChime } from '../audio/sound'
import { ReminderWatcher } from './ReminderWatcher'

vi.mock('../audio/sound', () => ({ playReminderChime: vi.fn() }))
vi.mock('../platform/notify', () => ({ notify: vi.fn() }))
let view: ReturnType<typeof renderReact>
const day = '2026-12-29'
function start(n = 1) {
  const habits = Array.from({ length: n }, (_, i) =>
    habitFixture(`h${i}`, day, {
      name: `private-${i}`,
      reminder: { start: '09:00', end: '10:00' }
    })
  )
  useAppStore.setState({
    habits,
    hydrated: true,
    settings: { ...useAppStore.getState().settings, enablePet: false, remindersEnabled: true }
  })
  view = renderReact(<ReminderWatcher />)
}
beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date(2026, 11, 29, 9, 40))
  vi.spyOn(document, 'hasFocus').mockReturnValue(false)
})
afterEach(() => {
  view?.unmount()
  useAppStore.setState(useAppStore.getInitialState(), true)
  useReminderStore.setState(useReminderStore.getInitialState(), true)
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.clearAllMocks()
})
it.each([1, 3, 100])('临近截止首次扫描 %i 项只投递一个匿名摘要并提交一次', (n) => {
  const write = vi.fn()
  const stop = useReminderStore.subscribe(write)
  try {
    start(n)
    act(() => vi.advanceTimersByTime(30000))
    expect(notify).toHaveBeenCalledTimes(1)
    expect(JSON.stringify(vi.mocked(notify).mock.calls)).not.toContain('private-')
    expect(playReminderChime).not.toHaveBeenCalled()
    expect(useReminderStore.getState().pending).toHaveLength(n)
    expect(write).toHaveBeenCalledTimes(1)
  } finally {
    stop()
  }
})
it('前台只提示一次，关闭提醒立即撤回', () => {
  vi.mocked(document.hasFocus).mockReturnValue(true)
  start(3)
  expect(playReminderChime).toHaveBeenCalledTimes(1)
  expect(notify).not.toHaveBeenCalled()
  act(() => useAppStore.getState().updateSettings({ remindersEnabled: false }))
  expect(useReminderStore.getState().pending).toHaveLength(0)
})
it('贪睡进入截止档后下一拍不重发，到期移除', () => {
  vi.setSystemTime(new Date(2026, 11, 29, 9, 25))
  start()
  const store = useReminderStore.getState()
  store.snooze('h0', Date.now() + 600000)
  store.dismiss('h0')
  act(() => vi.advanceTimersByTime(630000))
  expect(notify).toHaveBeenCalledTimes(2)
  act(() => vi.advanceTimersByTime(1500000))
  expect(useReminderStore.getState().pending).toHaveLength(0)
})
it('真实打卡立即移除，跨天恢复仅补当日', () => {
  start(2)
  act(() => {
    useAppStore.getState().checkIn('h0')
  })
  expect(useReminderStore.getState().pending.map((x) => x.habitId)).toEqual(['h1'])
  vi.setSystemTime(new Date(2026, 11, 30, 9, 45))
  act(() => {
    window.dispatchEvent(new Event('focus'))
  })
  expect(useReminderStore.getState().pending).toHaveLength(2)
  expect(notify).toHaveBeenCalledTimes(2)
})
