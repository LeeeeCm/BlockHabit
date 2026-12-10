import { act, type ReactNode } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { ReminderWatcher } from '../components/ReminderWatcher'
import { useAppStore } from '../store/appStore'
import { useReminderStore } from '../store/reminderStore'
import { FOCUS_SESSIONS_STORAGE_KEY, readFocusSessions, useTimerStore } from '../store/timerStore'
import { TimerWatcher } from './TimerWatcher'

vi.mock('../audio/sound', () => ({ playReminderChime: vi.fn() }))
vi.mock('../platform/notify', () => ({ notify: vi.fn(async () => false) }))

let root: Root | undefined

function mount(watcher: ReactNode) {
  root = createRoot(document.createElement('div'))
  act(() => root?.render(watcher))
}

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  vi.useFakeTimers()
  vi.setSystemTime(new Date(2026, 11, 8, 8))
})

afterEach(() => {
  act(() => root?.unmount())
  root = undefined
  useAppStore.setState(useAppStore.getInitialState(), true)
  useReminderStore.setState(useReminderStore.getInitialState(), true)
  useTimerStore.setState(useTimerStore.getInitialState(), true)
  localStorage.removeItem(FOCUS_SESSIONS_STORAGE_KEY)
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

it('shows the current reminder when an unread one from yesterday is still queued', () => {
  const habit = {
    id: 'read',
    name: 'current habit name',
    createdAt: new Date(2026, 11, 6).toISOString(),
    frequency: { type: 'daily' } as const,
    reminder: { start: '08:00' }
  }
  useAppStore.setState({ hydrated: true, habits: [habit] })
  useReminderStore.getState().push({
    habitId: habit.id,
    name: 'yesterday’s habit name',
    stage: 'start',
    start: '08:00',
    firedAt: new Date(2026, 11, 7, 8).getTime()
  })

  mount(<ReminderWatcher />)

  expect(useReminderStore.getState().pending).toEqual([
    { habitId: habit.id, name: habit.name, stage: 'start', start: '08:00', firedAt: Date.now() }
  ])
})

it('keeps the last session until habits are loaded, then removes it when there are no habits', () => {
  useAppStore.setState({ hydrated: false, habits: [] })
  useTimerStore.getState().start('removed', 300_000)

  mount(<TimerWatcher />)
  expect(Object.keys(readFocusSessions())).toEqual(['removed'])

  act(() => {
    useAppStore.setState({ hydrated: true })
    vi.advanceTimersByTime(1000)
  })

  expect(useTimerStore.getState().sessions).toEqual({})
  expect(readFocusSessions()).toEqual({})
})

it('runs the focus interval only while there is an active session', () => {
  const interval = vi.spyOn(window, 'setInterval')
  const clearInterval = vi.spyOn(window, 'clearInterval')
  useAppStore.setState({ hydrated: true })
  const habit = useAppStore.getState().addHabit('Study', { type: 'daily' })

  mount(<TimerWatcher />)
  try {
    expect(interval).not.toHaveBeenCalled()
    act(() => useTimerStore.getState().start(habit.id, 300_000))
    expect(interval).toHaveBeenCalledTimes(1)
    act(() => useTimerStore.getState().cancel(habit.id))
    expect(clearInterval).toHaveBeenCalledWith(interval.mock.results[0].value)
  } finally {
    interval.mockRestore()
    clearInterval.mockRestore()
  }
})
