import { act } from 'react'
import { afterEach, beforeEach, it, expect, vi } from 'vitest'
import { emitTo } from '@tauri-apps/api/event'
import { useAppStore } from '../store/appStore'
import { useReminderStore } from '../store/reminderStore'
import { useTimerStore, FOCUS_SESSIONS_STORAGE_KEY } from '../store/timerStore'
import { renderReact } from '../testSupport/react'
import { habitFixture } from '../testSupport/fixtures'
import { ReminderWatcher } from '../components/ReminderWatcher'
import { TimerWatcher } from './TimerWatcher'
import { PetSync } from './PetSync'
import { NUDGE_INTERVAL } from '../pet/companion'
import type { PetConfig } from '../pet/types'

let ready: ((e: { payload: string }) => void) | undefined
vi.mock('@tauri-apps/api/event', () => ({
  listen: async (_: string, fn: typeof ready) => {
    ready = fn
    return () => {
      if (ready === fn) ready = undefined
    }
  },
  emitTo: vi.fn(async () => {})
}))
vi.mock('../audio/sound', () => ({ playReminderChime: vi.fn() }))
vi.mock('../platform/notify', () => ({ notify: vi.fn(async () => false) }))
const day = '2026-12-21'
const habit = habitFixture('private-id', day, { name: 'private-name' })
const latest = () =>
  vi
    .mocked(emitTo)
    .mock.calls.filter(([label]) => label === 'pet')
    .at(-1)?.[2] as PetConfig
let view: ReturnType<typeof renderReact>
beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date(2026, 11, 21, 9))
  useAppStore.setState({
    hydrated: true,
    habits: [habit],
    settings: { ...useAppStore.getState().settings, petMode: 'lively' }
  })
})
afterEach(() => {
  view?.unmount()
  useAppStore.setState(useAppStore.getInitialState(), true)
  useReminderStore.setState(useReminderStore.getInitialState(), true)
  useTimerStore.setState(useTimerStore.getInitialState(), true)
  localStorage.removeItem(FOCUS_SESSIONS_STORAGE_KEY)
  localStorage.removeItem('blockhabit.petNudge.v1')
  vi.clearAllMocks()
  vi.useRealTimers()
})
it('同时到点合并提示，关闭后收回，不广播习惯名和 ID', () => {
  const habits = [habit, { ...habit, id: 'private-id-2' }].map((h) => ({
    ...h,
    reminder: { start: '09:00' }
  }))
  useAppStore.setState({ habits })
  view = renderReact(
    <>
      <PetSync day={day} total={2} unfinished={habits} />
      <ReminderWatcher />
    </>
  )
  expect(latest().due).toEqual({ count: 2, firedAt: Date.now() })
  expect(JSON.stringify(vi.mocked(emitTo).mock.calls)).not.toContain('private-')
  act(() => useReminderStore.getState().acknowledge())
  expect(latest().due).toBeUndefined()
})
it('专注会话驱动桌宠，延长和取消同步且不产生打卡', () => {
  view = renderReact(
    <>
      <PetSync day={day} total={1} unfinished={[habit]} />
      <TimerWatcher />
    </>
  )
  const timers = useTimerStore.getState()
  act(() => timers.start(habit.id, 60000))
  expect(latest().focus).toEqual({ endsAt: Date.now() + 60000, ready: false })
  act(() => vi.advanceTimersByTime(60000))
  expect(latest().focus?.ready).toBe(true)
  act(() => {
    timers.extend(habit.id)
  })
  expect(latest().focus).toEqual({ endsAt: Date.now() + 300000, ready: false })
  act(() => timers.cancel(habit.id))
  expect(latest().focus).toBeUndefined()
  expect(useAppStore.getState().checkIns).toHaveLength(0)
})
it('活泼模式单独对未设时间的待办启动低频提醒，关闭后不再唤醒', () => {
  view = renderReact(<PetSync day={day} total={1} unfinished={[habit]} />)
  act(() => vi.advanceTimersByTime(NUDGE_INTERVAL))
  expect(latest().nudgeAt).toBe(Date.now())
  // jsdom 延后 1ms 派发本次限频写入的 storage 事件，先单独排空。
  act(() => vi.advanceTimersByTime(1))
  view.rerender(null)
  expect(vi.getTimerCount()).toBe(0)
})
it.each(['quiet', 'companion', 'muted', 'skipped', 'scheduled', 'focus', 'complete'] as const)(
  '%s 不安排额外提醒',
  (reason) => {
    const settings = useAppStore.getState().settings
    if (reason === 'quiet' || reason === 'companion')
      useAppStore.setState({ settings: { ...settings, petMode: reason } })
    if (reason === 'muted')
      useAppStore.setState({ settings: { ...settings, remindersEnabled: false } })
    if (reason === 'skipped')
      useAppStore.setState({ reminderLog: { [habit.id]: { date: day, action: 'skipped' } } })
    if (reason === 'focus') useTimerStore.getState().start(habit.id, 300000)
    const unfinished =
      reason === 'complete'
        ? []
        : reason === 'scheduled'
          ? [{ ...habit, reminder: { start: '09:00' } }]
          : [habit]
    view = renderReact(<PetSync day={day} total={1} unfinished={unfinished} />)
    act(() => vi.advanceTimersByTime(NUDGE_INTERVAL))
    expect(latest().nudgeAt).toBeUndefined()
    expect(vi.getTimerCount()).toBe(0)
  }
)

it('静止不再盲发；桌宠重载后只向请求窗口补发当前摘要', async () => {
  view = renderReact(<PetSync day={day} total={1} unfinished={[habit]} />)
  await act(async () => {})
  vi.mocked(emitTo).mockClear()
  act(() => vi.advanceTimersByTime(700))
  expect(emitTo).not.toHaveBeenCalled()
  ready?.({ payload: 'pet' })
  expect(emitTo).toHaveBeenCalledTimes(1)
  expect(latest().total).toBe(1)
})
it('领取全勤才推送庆祝，辅助窗重载不补播', async () => {
  useAppStore.getState().checkIn(habit.id)
  view = renderReact(<PetSync day={day} total={1} unfinished={[]} />)
  await act(async () => {})
  expect(latest().reward).toBeUndefined()
  act(() => {
    useAppStore.getState().checkInDay()
  })
  expect(latest().reward?.kind).toBe('attendance')
  ready?.({ payload: 'pet' })
  expect(latest().reward).toBeUndefined()
})
