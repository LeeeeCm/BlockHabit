import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { expect, it, vi } from 'vitest'
import type { CheckIn, Habit, HabitPeriod } from '../../types'
import { currentStreakWithResilience } from '../../logic/streak'
import { TodayHabitSections } from './TodayHabitSections'
import { PERIOD_ORDER } from './todayUtils'

vi.mock('../../logic/streak', async (importOriginal) => {
  const streak = await importOriginal<typeof import('../../logic/streak')>()
  return {
    ...streak,
    currentStreakWithResilience: vi.fn(streak.currentStreakWithResilience)
  }
})

vi.mock('../../components/HabitRow', () => ({
  HabitRow: ({
    habit,
    done,
    onEdit
  }: {
    habit: Habit
    done: boolean
    onEdit: (habit: Habit) => void
  }) => <button onClick={() => onEdit(habit)}>{done ? '完成' : '未完成'}</button>
}))

it('reuses Today card derivation across callback changes and refreshes it when check-ins change', () => {
  const habit: Habit = {
    id: 'reading',
    name: '阅读',
    createdAt: '2026-01-01',
    frequency: { type: 'daily' }
  }
  const day = '2026-11-11'
  const grouped = new Map<HabitPeriod, Habit[]>(
    PERIOD_ORDER.map((p) => [p, p === 'any' ? [habit] : []])
  )
  const props = {
    grouped,
    day,
    now: new Date(day + 'T10:00:00'),
    enableGentleDecay: true,
    onCheck: vi.fn(),
    onNoteSaved: vi.fn()
  }
  const container = document.createElement('div')
  const root = createRoot(container)
  const empty: CheckIn[] = []
  const onEdit = vi.fn()
  const onEditNext = vi.fn()
  const streak = vi.mocked(currentStreakWithResilience)
  streak.mockClear()

  try {
    act(() => root.render(<TodayHabitSections {...props} checkIns={empty} onEdit={onEdit} />))
    expect(container.textContent).toContain('未完成')
    expect(streak).toHaveBeenCalledTimes(1)
    streak.mockClear()

    act(() => root.render(<TodayHabitSections {...props} checkIns={empty} onEdit={onEditNext} />))
    expect.soft(streak).not.toHaveBeenCalled()
    act(() => container.querySelector('button')!.click())
    expect(onEditNext).toHaveBeenCalledExactlyOnceWith(habit)
    expect(onEdit).not.toHaveBeenCalled()
    streak.mockClear()

    const checkIns: CheckIn[] = [
      { id: 'today', habitId: habit.id, date: day, at: day + 'T09:00:00' }
    ]
    act(() =>
      root.render(<TodayHabitSections {...props} checkIns={checkIns} onEdit={onEditNext} />)
    )
    expect(streak).toHaveBeenCalledTimes(1)
    expect(container.querySelector('button')?.textContent).toBe('完成')
  } finally {
    act(() => root.unmount())
  }
})
