import type { Habit, CheckIn } from '../types'
import { dateKey, parseKey, weekStart, addDays, localDateKeyOfIso } from './dates'
import { isHabitDueOnDay, habitMetOnDay, dayCheckInsFor } from './checkin'

export type Period = 'week' | 'month'

export function reviewRange(today: string, period: Period, offset: number) {
  const d = parseKey(today)
  const month = (n: number) => new Date(d.getFullYear(), d.getMonth() + n, 1)
  const start = period === 'month' ? month(offset) : addDays(weekStart(d), 7 * offset)
  const end = period === 'month' ? addDays(month(offset + 1), -1) : addDays(start, 6)
  return { from: dateKey(start), to: offset === 0 ? today : dateKey(end) }
}

interface DayItem {
  name: string
  id: string
  met: boolean
  weekly: boolean
  due: boolean
  minutes: number
  notes: string[]
}
export interface ReviewDay {
  date: string
  items: DayItem[]
  met: number
  due: number
  minutes: number
}

function summarize(
  habits: Habit[],
  checks: CheckIn[],
  from: string,
  to: string,
  today: string,
  period: Period,
  rateOnly = false
) {
  const days: ReviewDay[] = []
  const weekly: { name: string; week: string; met: number; goal: number }[] = []
  const misses = new Map<Habit, number>()
  const ranges = habits.map((h) => ({
    habit: h,
    start: localDateKeyOfIso(h.createdAt),
    end: localDateKeyOfIso(h.archivedAt)
  }))
  let met = 0,
    due = 0,
    minutes = 0
  for (let d = parseKey(from); dateKey(d) <= to; d = addDays(d, 1)) {
    const date = dateKey(d)
    const row: ReviewDay = { date, items: [], met: 0, due: 0, minutes: 0 }
    const monday = weekStart(d)
    for (const { habit: h, start, end } of ranges) {
      const isWeekly = h.frequency.type === 'weekly'
      if (rateOnly && isWeekly) continue
      const active = (!start || start <= date) && (!end || end >= date)
      // 月报按周日归属完整配额，避免同一周跨月结算两遍。
      if (
        h.frequency.type === 'weekly' &&
        (period === 'week' ? date === to : d.getDay() === 0) &&
        (!start || start <= date) &&
        (!end || end >= dateKey(monday))
      ) {
        let hits = 0
        for (let w = monday; w <= d; w = addDays(w, 1)) {
          const key = dateKey(w)
          if ((start && start > key) || (end && end < key)) continue
          if (dayCheckInsFor(checks, h.id, key).length && habitMetOnDay(h, checks, key)) hits++
        }
        weekly.push({ name: h.name, week: dateKey(monday), met: hits, goal: h.frequency.times })
      }
      const scheduled = active && !isWeekly && isHabitDueOnDay(h, date)
      if (rateOnly) {
        if (scheduled) {
          row.due++
          if (habitMetOnDay(h, checks, date)) row.met++
        }
        continue
      }
      const entries = dayCheckInsFor(checks, h.id, date)
      if (!scheduled && !entries.length) continue
      const hit = habitMetOnDay(h, checks, date)
      const mins = entries.reduce(
        (n, c) =>
          n + (!c.streakRepair && c.actualMinutes && c.actualMinutes > 0 ? c.actualMinutes : 0),
        0
      )
      row.minutes += mins
      if (scheduled) {
        row.due++
        if (hit) row.met++
        else if (!h.archivedAt && date < today) misses.set(h, (misses.get(h) ?? 0) + 1)
      }
      row.items.push({
        id: h.id,
        name: h.name,
        minutes: mins,
        met: hit,
        weekly: isWeekly,
        due: scheduled,
        notes: entries.flatMap((c) => (c.note?.trim() ? [c.note] : []))
      })
    }
    met += row.met
    due += row.due
    minutes += row.minutes
    days.push(row)
  }
  const suggestion = [...misses].filter(([, n]) => n >= 2).sort((a, b) => b[1] - a[1])[0]
  return {
    from,
    to,
    days,
    weekly,
    met,
    due,
    minutes,
    rate: due ? Math.round((met * 100) / due) : null,
    suggestion
  }
}

export function periodReview(
  habits: Habit[],
  checks: CheckIn[],
  today: string,
  period: Period,
  offset: number
) {
  const { from, to } = reviewRange(today, period, offset)
  const prev = reviewRange(today, period, offset - 1)
  if (offset === 0) {
    const corresponding =
      period === 'week'
        ? addDays(parseKey(to), -7)
        : addDays(parseKey(prev.from), parseKey(to).getDate() - 1)
    if (dateKey(corresponding) < prev.to) prev.to = dateKey(corresponding)
  }
  return {
    trend:
      period === 'month'
        ? Array.from({ length: 6 }, (_, i) => {
            const monthOffset = offset - 5 + i
            const month = reviewRange(today, period, monthOffset)
            return {
              offset: monthOffset,
              month: month.from.slice(0, 7),
              rate: summarize(habits, checks, month.from, month.to, today, period, true).rate
            }
          })
        : [],
    current: summarize(habits, checks, from, to, today, period),
    previous: summarize(habits, checks, prev.from, prev.to, today, period)
  }
}
