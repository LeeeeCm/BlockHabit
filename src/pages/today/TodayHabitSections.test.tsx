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

it('所有时段共用一个网格，奇数个卡片按时段结束换行，单组隐藏标题', () => {
  const habit = (id: string): Habit => ({
    id,
    name: id,
    createdAt: '2026-01-01',
    frequency: { type: 'daily' }
  })
  const container = document.createElement('div')
  const root = createRoot(container)
  const render = (grouped: Map<HabitPeriod, Habit[]>) =>
    act(() =>
      root.render(
        <TodayHabitSections
          grouped={grouped}
          day="2026-12-29"
          now={new Date('2026-12-29T10:00:00')}
          enableGentleDecay={false}
          checkIns={[]}
          onCheck={vi.fn()}
          onEdit={vi.fn()}
          onNoteSaved={vi.fn()}
        />
      )
    )
  try {
    const items = ['a', 'b', 'c'].map(habit)
    render(
      new Map([
        ['any', items],
        ['evening', [habit('d')]]
      ])
    )
    expect(container.querySelectorAll('.habit-grid')).toHaveLength(1)
    const grid = container.querySelector<HTMLElement>('.habit-grid')!
    expect(grid.querySelectorAll('.habit-period')).toHaveLength(2)
    expect(grid.style.getPropertyValue('--habit-pairs')).toBe(
      'auto repeat(2, 1fr) auto repeat(1, 1fr)'
    )
    expect(grid.style.getPropertyValue('--habit-singles')).toBe(
      'auto repeat(3, 1fr) auto repeat(1, 1fr)'
    )
    render(new Map([['any', items]]))
    expect(grid.querySelector('.habit-period')).toBeNull()
    expect(grid.style.getPropertyValue('--habit-pairs')).toBe('repeat(2, 1fr)')
    render(new Map())
    expect(container.querySelector('.habit-grid')).toBeNull()
  } finally {
    act(() => root.unmount())
  }
})
