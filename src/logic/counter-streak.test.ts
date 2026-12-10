import { describe, expect, it } from 'vitest'
import { bestStreak, currentStreak, currentStreakWithResilience } from './streak'
import { checkInIndexOf, counterHabitDaysOf } from './checkInIndex'
import { addDays, dateKey } from './dates'
import { mulberry32, randInt } from '../testSupport/random'
import type { CheckIn, Habit } from '../types'

const habit: Habit = {
  id: 'counter',
  name: 'Counter',
  kind: 'counter',
  targetValue: 3,
  frequency: { type: 'daily' },
  createdAt: '2026-01-01T00:00:00.000Z'
}
const ci = (date: string, value?: number, extra: Partial<CheckIn> = {}): CheckIn => ({
  id: `${date}-${value}`,
  habitId: habit.id,
  date,
  at: `${date}T12:00:00.000Z`,
  value,
  ...extra
})

describe('counter streak counts achieved days', () => {
  it('matches a seeded independent daily reference across targets and mixed facts', () => {
    const random = mulberry32(0x20261209)
    const today = new Date(2026, 7, 31, 12)
    const dates = Array.from({ length: 40 }, (_, i) => dateKey(addDays(today, i - 39)))
    const entries: CheckIn[] = []
    for (const id of ['counter', 'other']) {
      dates.forEach((date, day) => {
        const count = randInt(random, 0, 4)
        for (let n = 0; n < count; n++) {
          entries.push({
            id: `${id}-${day}-${n}`,
            habitId: id,
            date,
            at: `${date}T12:00:00.000Z`,
            value: randInt(random, -2, 4),
            deletedAt: randInt(random, 0, 4) === 0 ? '2026-09-01T00:00:00.000Z' : undefined,
            streakRepair: randInt(random, 0, 12) === 0 || undefined
          })
        }
      })
    }
    const index = checkInIndexOf(entries)
    for (const id of ['counter', 'other']) {
      for (const target of [undefined, 1, 2, 4, 7]) {
        const candidate: Habit = { ...habit, id, targetValue: target }
        // Scan raw facts for each day independently of the production index.
        const achieved = dates.map((date) => {
          const live = entries.filter((c) => c.habitId === id && c.date === date && !c.deletedAt)
          return (
            live.length > 0 &&
            (live.some((c) => c.streakRepair) ||
              live.reduce((sum, c) => sum + (c.value ?? 0), 0) >= (target ?? 1))
          )
        })
        expect(counterHabitDaysOf(index, id, target ?? 1).keys).toEqual(
          dates.filter((_, i) => achieved[i])
        )
        let best = 0
        let run = 0
        for (const done of achieved) {
          run = done ? run + 1 : 0
          best = Math.max(best, run)
        }
        let end = achieved.length - 1
        if (!achieved[end]) end--
        let current = 0
        while (end >= 0 && achieved[end]) {
          current++
          end--
        }
        expect(currentStreak(candidate, entries, today)).toBe(current)
        expect(bestStreak(candidate, entries)).toBe(best)
      }
    }
  })
  it('uses the daily sum, ignores tombstones, and reacts to target changes on the same index', () => {
    const entries = [
      ci('2026-08-19', 3),
      ci('2026-08-20', 1),
      ci('2026-08-20', 2),
      ci('2026-08-21', 2),
      ci('2026-08-21', 1, { deletedAt: '2026-08-22T00:00:00Z' })
    ]
    const today = new Date(2026, 7, 21)
    expect(currentStreak(habit, entries, today)).toBe(2)
    expect(bestStreak(habit, entries)).toBe(2)
    expect(currentStreak({ ...habit, targetValue: 2 }, entries, today)).toBe(3)
    expect(currentStreak(habit, entries, today)).toBe(2)
  })

  it('counts achieved days for weekly streak, preserving an unfinished current week', () => {
    const weekly: Habit = { ...habit, frequency: { type: 'weekly', times: 2 } }
    const entries = [
      ci('2026-08-11', 3),
      ci('2026-08-13', 3),
      ci('2026-08-18', 3),
      ci('2026-08-20', 1)
    ]
    expect(currentStreak(weekly, entries, new Date(2026, 7, 21))).toBe(1)
    expect(bestStreak(weekly, entries)).toBe(1)
  })

  it('retains custom rest-day behavior while requiring an achieved active check-in', () => {
    const custom: Habit = { ...habit, frequency: { type: 'custom', days: [1, 3, 5] } }
    const entries = [
      ci('2026-08-17', 3),
      ci('2026-08-18', 1),
      ci('2026-08-19', 3),
      ci('2026-08-21', 3)
    ]
    expect(currentStreak(custom, entries, new Date(2026, 7, 22))).toBe(3)
    expect(bestStreak(custom, entries)).toBe(3)
  })

  it('applies resilience to achieved days instead of partial records', () => {
    const entries = [ci('2026-08-19', 3), ci('2026-08-20', 1), ci('2026-08-21', 3)]
    expect(currentStreakWithResilience(habit, entries, new Date(2026, 7, 21), true)).toMatchObject({
      streak: 2,
      protectedContinuation: true
    })
    expect(currentStreakWithResilience(habit, entries, new Date(2026, 7, 21), false).streak).toBe(1)
  })
})
