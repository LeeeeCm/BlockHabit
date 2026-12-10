import { checkInAtNoonUtc as ci } from '../testSupport/fixtures'
import { describe, it, expect } from 'vitest'
import {
  canCheckIn,
  canCheckInHabit,
  canClaimDay,
  dayCheckInsFor,
  dayCompletionRatio,
  weekCountFor,
  habitMetOnDay,
  habitDoneOnDay,
  habitActiveOnDay,
  isDayComplete,
  isHabitDueOnDay
} from './checkin'
import { addDays, dateKey, parseKey, weekStart } from './dates'
import { mulberry32, randInt } from '../testSupport/random'
import { processEnv } from '../testSupport/env'
import type { Habit, CheckIn } from '../types'

const daily: Habit = {
  id: 'h1',
  name: '读书',
  frequency: { type: 'daily' },
  createdAt: '2026-08-01T00:00:00.000Z'
}
const weekly3: Habit = {
  id: 'h2',
  name: '健身',
  frequency: { type: 'weekly', times: 3 },
  createdAt: '2026-08-01T00:00:00.000Z'
}
const weekdays: Habit = {
  id: 'h4',
  name: '上班',
  frequency: { type: 'custom', days: [1, 2, 3, 4, 5] },
  createdAt: '2026-08-01T00:00:00.000Z'
}

describe('canCheckIn', () => {
  it('ok for daily habit with no check-in today', () => {
    const r = canCheckIn([daily], [], 'h1', '2026-08-22')
    expect(r).toEqual({ ok: true })
  })

  it('rejects unknown habit', () => {
    expect(canCheckIn([], [], 'nope', '2026-08-22')).toEqual({ ok: false, reason: 'no-habit' })
  })

  it('rejects archived habit', () => {
    const archived = { ...daily, archivedAt: '2026-08-20T00:00:00.000Z' }
    expect(canCheckIn([archived], [], 'h1', '2026-08-22')).toEqual({
      ok: false,
      reason: 'archived'
    })
  })

  it('rejects same-day repeat (daily)', () => {
    const r = canCheckIn([daily], [ci('h1', '2026-08-22')], 'h1', '2026-08-22')
    expect(r).toEqual({ ok: false, reason: 'already' })
  })

  it('weekly: ok before quota, rejects at quota', () => {
    const week = [ci('h2', '2026-08-17'), ci('h2', '2026-08-18')]
    expect(canCheckIn([weekly3], week, 'h2', '2026-08-19').ok).toBe(true)
    const full = [...week, ci('h2', '2026-08-19')]
    // 8-19 已打过，但用另一天验证周频上限
    expect(canCheckIn([weekly3], full, 'h2', '2026-08-20')).toEqual({
      ok: false,
      reason: 'weekly-full'
    })
  })

  it('weekly: previous week does not count toward this week', () => {
    const prev = [ci('h2', '2026-08-10'), ci('h2', '2026-08-11'), ci('h2', '2026-08-12')]
    expect(canCheckIn([weekly3], prev, 'h2', '2026-08-19').ok).toBe(true)
  })

  it('weekly counter: quota full but day target unmet → still allowed to step', () => {
    const weeklyCounter: Habit = {
      id: 'h3',
      name: '喝水',
      frequency: { type: 'weekly', times: 2 },
      kind: 'counter',
      targetValue: 2000,
      step: 250,
      unit: 'ml',
      createdAt: '2026-08-01T00:00:00.000Z'
    }
    // 本周配额已用满（周内已有 2 次步进），当日数值尚未达标
    const fullWeek = [
      {
        id: 'h3-08-17',
        habitId: 'h3',
        date: '2026-08-17',
        at: '2026-08-17T12:00:00.000Z',
        value: 500
      },
      {
        id: 'h3-08-18',
        habitId: 'h3',
        date: '2026-08-18',
        at: '2026-08-18T12:00:00.000Z',
        value: 500
      }
    ]
    // counter 的"完成"以当日 targetValue 为准，周配额不拦截步进
    expect(canCheckIn([weeklyCounter], fullWeek, 'h3', '2026-08-20')).toEqual({ ok: true })
    // 当日达标后即视为完成，全勤判定一致
    const metDay = [
      ...fullWeek,
      {
        id: 'h3-08-20',
        habitId: 'h3',
        date: '2026-08-20',
        at: '2026-08-20T12:00:00.000Z',
        value: 2000
      }
    ]
    expect(habitMetOnDay(weeklyCounter, metDay, '2026-08-20')).toBe(true)
    expect(isDayComplete([weeklyCounter], metDay, '2026-08-20')).toBe(true)
  })
})

describe('weekCountFor', () => {
  it('counts only this week', () => {
    const cs = [
      ci('h2', '2026-08-16'),
      ci('h2', '2026-08-17'),
      ci('h2', '2026-08-18'),
      ci('h2', '2026-08-22')
    ]
    // 8-16 属于上周（周日），8-22 属于本周（周六）
    expect(weekCountFor(cs, 'h2', '2026-08-22')).toBe(3)
  })
})

describe('habitMetOnDay（周频）', () => {
  it('today check-in counts as met even before weekly quota', () => {
    const cs = [ci('h2', '2026-08-17')]
    expect(habitMetOnDay(weekly3, cs, '2026-08-17')).toBe(true)
    // 同周未打卡的另一天仍是未完成
    expect(habitMetOnDay(weekly3, cs, '2026-08-18')).toBe(false)
  })

  it('week quota met keeps remaining days completed', () => {
    const cs = [ci('h2', '2026-08-17'), ci('h2', '2026-08-18'), ci('h2', '2026-08-19')]
    expect(habitMetOnDay(weekly3, cs, '2026-08-22')).toBe(true)
  })

  it('deleted check-in does not count today', () => {
    const deleted = {
      ...ci('h2', '2026-08-17'),
      deletedAt: '2026-08-17T13:00:00.000Z'
    }
    expect(habitMetOnDay(weekly3, [deleted], '2026-08-17')).toBe(false)
  })

  it('counter without targetValue uses 1 instead of weekly quota', () => {
    const counter: Habit = {
      id: 'h5',
      name: '喝水',
      kind: 'counter',
      frequency: { type: 'weekly', times: 3 },
      createdAt: '2026-08-01T00:00:00.000Z'
    }
    const zero = { ...ci('h5', '2026-08-17'), value: 0 }
    expect(habitMetOnDay(counter, [zero], '2026-08-17')).toBe(false)
    const one = { ...ci('h5', '2026-08-17'), value: 1 }
    expect(habitMetOnDay(counter, [one], '2026-08-17')).toBe(true)
  })
})

describe('habitDoneOnDay（今日卡片完成态）', () => {
  it('自定义休息日无打卡 → 免战、不算完成', () => {
    expect(habitDoneOnDay(weekdays, [], '2026-08-22')).toBe(false)
  })

  it('自定义休息日主动打卡 → 完成且可撤销', () => {
    expect(habitDoneOnDay(weekdays, [ci('h4', '2026-08-22')], '2026-08-22')).toBe(true)
  })

  it('自定义执行日仍按当天打卡判定', () => {
    expect(habitDoneOnDay(weekdays, [], '2026-08-17')).toBe(false)
    expect(habitDoneOnDay(weekdays, [ci('h4', '2026-08-17')], '2026-08-17')).toBe(true)
  })

  it('周频：今日打卡或本周配额满都算完成', () => {
    expect(habitDoneOnDay(weekly3, [ci('h2', '2026-08-17')], '2026-08-17')).toBe(true)
    const quota = [ci('h2', '2026-08-17'), ci('h2', '2026-08-18'), ci('h2', '2026-08-19')]
    expect(habitDoneOnDay(weekly3, quota, '2026-08-22')).toBe(true)
  })
})

describe('isDayComplete', () => {
  it('true when every active habit met', () => {
    const habits = [daily, weekly3]
    const cs = [
      ci('h1', '2026-08-22'),
      ci('h2', '2026-08-20'),
      ci('h2', '2026-08-21'),
      ci('h2', '2026-08-22')
    ]
    expect(isDayComplete(habits, cs, '2026-08-22')).toBe(true)
  })

  it('false when a daily habit missing', () => {
    const cs = [ci('h2', '2026-08-22')]
    expect(isDayComplete([daily, weekly3], cs, '2026-08-22')).toBe(false)
  })

  it('weekly habit met via earlier week quota', () => {
    const cs = [
      ci('h1', '2026-08-22'),
      ci('h2', '2026-08-17'),
      ci('h2', '2026-08-18'),
      ci('h2', '2026-08-19')
    ]
    expect(isDayComplete([daily, weekly3], cs, '2026-08-22')).toBe(true)
  })

  it("weekly habit met by today's check-in alone", () => {
    const cs = [ci('h1', '2026-08-22'), ci('h2', '2026-08-22')]
    expect(isDayComplete([daily, weekly3], cs, '2026-08-22')).toBe(true)
  })

  it('ignores archived habits', () => {
    const archived = { ...weekly3, archivedAt: '2026-08-21T00:00:00.000Z' }
    expect(isDayComplete([daily, archived], [ci('h1', '2026-08-22')], '2026-08-22')).toBe(true)
  })

  it('no habits → false (空状态不算全完成)', () => {
    expect(isDayComplete([], [], '2026-08-22')).toBe(false)
  })
})

// ── 差分测试：达标判定 ≡ 朴素 filter 实现。
// 这些函数已改为走打卡索引（O(1) 查表）；下面把重写前的逐条 filter 写法原样保留作基准。
function refDay(cs: CheckIn[], habitId: string, day: string): CheckIn[] {
  return cs.filter((c) => c.habitId === habitId && c.date === day && !c.deletedAt)
}
function refWeekCount(cs: CheckIn[], habitId: string, day: string): number {
  const start = weekStart(parseKey(day))
  const end = addDays(start, 7)
  return cs.filter((c) => {
    if (c.deletedAt) return false
    if (c.habitId !== habitId) return false
    const d = parseKey(c.date)
    return d >= start && d < end
  }).length
}
function refMet(habit: Habit, cs: CheckIn[], day: string): boolean {
  if (habit.frequency.type === 'custom' && !isHabitDueOnDay(habit, day)) return true
  if (habit.kind === 'counter') {
    return (
      refDay(cs, habit.id, day).reduce((sum, c) => sum + (c.value ?? 0), 0) >=
      (habit.targetValue ?? 1)
    )
  }
  if (habit.frequency.type === 'daily' || habit.frequency.type === 'custom') {
    return refDay(cs, habit.id, day).length > 0
  }
  if (habit.frequency.type === 'weekly') {
    return (
      refDay(cs, habit.id, day).length > 0 ||
      refWeekCount(cs, habit.id, day) >= habit.frequency.times
    )
  }
  return false
}
function refDone(habit: Habit, cs: CheckIn[], day: string): boolean {
  if (habit.frequency.type === 'custom' && !isHabitDueOnDay(habit, day)) {
    return refDay(cs, habit.id, day).length > 0
  }
  return refMet(habit, cs, day)
}
function refActive(h: Habit, day: string): boolean {
  const d = parseKey(day)
  const next = addDays(d, 1)
  if (new Date(h.createdAt) >= next) return false
  if (h.archivedAt && new Date(h.archivedAt) < d) return false
  return true
}
function refRatio(habits: Habit[], cs: CheckIn[], day: string): number {
  const active = habits.filter((h) => refActive(h, day))
  if (active.length === 0) return -1
  return active.filter((h) => refMet(h, cs, day)).length / active.length
}

describe('差分测试：达标判定 ≡ 朴素 filter 实现', () => {
  function randomHabit(rand: () => number, id: string): Habit {
    const roll = rand()
    const kindRoll = rand()
    const kind: Habit['kind'] = kindRoll < 0.2 ? 'counter' : kindRoll < 0.5 ? 'focus' : 'instant'
    const base: Omit<Habit, 'frequency'> = {
      id,
      name: id,
      createdAt: `${['2026-01-01', '2026-11-20', '2026-12-02'][randInt(rand, 0, 2)]}T08:00:00.000Z`,
      kind,
      targetValue: kind === 'counter' ? randInt(rand, 1, 3) : undefined
    }
    if (roll < 0.34) return { ...base, frequency: { type: 'daily' } }
    if (roll < 0.67) return { ...base, frequency: { type: 'weekly', times: randInt(rand, 1, 4) } }
    const days = [1, 2, 3, 4, 5, 6, 7].filter(() => rand() < 0.5)
    if (days.length === 0) days.push(randInt(rand, 1, 7))
    return { ...base, frequency: { type: 'custom', days } }
  }

  it('dayCheckInsFor / weekCountFor / habitMetOnDay / habitDoneOnDay / 比例：随机数据逐一相等', () => {
    const rand = mulberry32(20261207)
    const habits = [randomHabit(rand, 'a'), randomHabit(rand, 'b'), randomHabit(rand, 'c')]
    habits[2].archivedAt = '2026-12-01T10:00:00.000Z' // 一个已归档
    const checkIns: CheckIn[] = []
    let n = 0
    for (let offset = 40; offset >= 0; offset--) {
      const d = dateKey(addDays(new Date(2026, 11, 6), -offset))
      for (const h of habits) {
        for (let k = 0, copies = randInt(rand, 0, 3); k < copies; k++) {
          checkIns.push({
            id: `c${n++}`,
            habitId: h.id,
            date: d,
            at: `${d}T12:00:00.000Z`,
            value: h.kind === 'counter' ? randInt(rand, 1, 2) : undefined,
            deletedAt: rand() < 0.15 ? `${d}T13:00:00.000Z` : undefined
          })
        }
      }
    }
    for (let i = checkIns.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1))
      ;[checkIns[i], checkIns[j]] = [checkIns[j], checkIns[i]]
    }
    const today = '2026-12-06'
    for (let offset = 0; offset <= 45; offset++) {
      const day = dateKey(addDays(new Date(2026, 11, 6), -offset))
      for (const h of habits) {
        const ctx = `${day} ${h.id} ${JSON.stringify(h.frequency)} kind=${h.kind}`
        expect(dayCheckInsFor(checkIns, h.id, day), ctx).toEqual(refDay(checkIns, h.id, day))
        expect(weekCountFor(checkIns, h.id, day), ctx).toBe(refWeekCount(checkIns, h.id, day))
        expect(habitMetOnDay(h, checkIns, day), ctx).toBe(refMet(h, checkIns, day))
        expect(habitDoneOnDay(h, checkIns, day), ctx).toBe(refDone(h, checkIns, day))
      }
      expect(dayCompletionRatio(habits, checkIns, day), day).toBe(refRatio(habits, checkIns, day))
      expect(isDayComplete(habits, checkIns, day), day).toBe(
        habits.filter((h) => !h.archivedAt).length > 0 &&
          habits.filter((h) => !h.archivedAt).every((h) => refMet(h, checkIns, day))
      )
    }
    // 领块：今日已领过优先于一切；否则等价于「全部在册习惯达标」
    expect(canClaimDay(habits, checkIns, [], today).ok).toBe(isDayComplete(habits, checkIns, today))
    expect(
      canClaimDay(
        habits,
        checkIns,
        [{ date: today, claimedAt: '', blockId: '', blueprintId: '' }],
        today
      )
    ).toEqual({
      ok: false,
      reason: 'already'
    })
  })

  it('canCheckInHabit ≡ 朴素判定', () => {
    const rand = mulberry32(99)
    const weekly = randomHabit(rand, 'w')
    if (weekly.frequency.type !== 'weekly') weekly.frequency = { type: 'weekly', times: 2 }
    const day = '2026-12-06'
    const count = refWeekCount([], weekly.id, day)
    expect(canCheckInHabit(weekly, [], day)).toEqual(
      count >= weekly.frequency.times ? { ok: false, reason: 'weekly-full' } : { ok: true }
    )
    const once: CheckIn = { id: 'x', habitId: weekly.id, date: day, at: '' }
    expect(canCheckInHabit(weekly, [once], day)).toEqual({ ok: false, reason: 'already' })
    expect(canCheckInHabit({ ...weekly, archivedAt: '' + '2026-12-01' }, [], day)).toEqual({
      ok: false,
      reason: 'archived'
    })
  })
})

describe('habitActiveOnDay：时间戳的本地日口径', () => {
  it('纯日期的 createdAt / archivedAt 按本地零点理解（西半球不落到前一天）', () => {
    const original = processEnv?.TZ
    try {
      processEnv!.TZ = 'America/New_York' // UTC-5：UTC 零点落在前一天 19:00
      const h: Habit = {
        id: 'd',
        name: 'd',
        frequency: { type: 'daily' },
        createdAt: '2026-08-22',
        archivedAt: '2026-08-25'
      }
      expect(habitActiveOnDay(h, '2026-08-22')).toBe(true) // 创建当天在册
      // 旧实现把 '2026-08-22' 当 UTC 零点（= 本地 08-21 19:00）→ 误判为 08-21 已在册
      expect(habitActiveOnDay(h, '2026-08-21')).toBe(false)
      expect(habitActiveOnDay(h, '2026-08-25')).toBe(true) // 归档当天仍计入
      expect(habitActiveOnDay(h, '2026-08-26')).toBe(false)
    } finally {
      if (processEnv) {
        if (original === undefined) delete processEnv.TZ
        else processEnv.TZ = original
      }
    }
  })
})

const weekly2: Habit = {
  id: 'h2',
  name: '健身',
  frequency: { type: 'weekly', times: 2 },
  createdAt: '2026-08-01T00:00:00.000Z'
}

describe('canClaimDay（每日全任务完成才掉一块积木）', () => {
  it('no active habits → no-habits', () => {
    expect(canClaimDay([], [], [], '2026-08-22')).toEqual({ ok: false, reason: 'no-habits' })
  })

  it('not all habits done → incomplete', () => {
    const cs = [ci('h1', '2026-08-22')]
    expect(canClaimDay([daily, weekly2], cs, [], '2026-08-22')).toEqual({
      ok: false,
      reason: 'incomplete'
    })
  })

  it('weekly habit met via week quota counts as done', () => {
    const cs = [ci('h1', '2026-08-22'), ci('h2', '2026-08-18'), ci('h2', '2026-08-19')]
    expect(canClaimDay([daily, weekly2], cs, [], '2026-08-22').ok).toBe(true)
  })

  it('weekly habit checked in today counts as done before quota', () => {
    const cs = [ci('h1', '2026-08-22'), ci('h2', '2026-08-22')]
    expect(canClaimDay([daily, weekly2], cs, [], '2026-08-22').ok).toBe(true)
  })

  it('all done → ok', () => {
    const daily2 = { ...daily, id: 'h3' }
    const cs = [ci('h1', '2026-08-22'), ci('h3', '2026-08-22')]
    expect(canClaimDay([daily, daily2], cs, [], '2026-08-22')).toEqual({ ok: true })
  })

  it('already claimed today → already', () => {
    const cs = [ci('h1', '2026-08-22')]
    expect(
      canClaimDay(
        [daily],
        cs,
        [
          {
            date: '2026-08-22',
            claimedAt: '2026-08-22T20:00:00.000Z',
            blockId: '',
            blueprintId: 'plant'
          }
        ],
        '2026-08-22'
      )
    ).toEqual({ ok: false, reason: 'already' })
  })

  it('archived habits ignored', () => {
    const archived = { ...weekly2, archivedAt: '2026-08-20T00:00:00.000Z' }
    const cs = [ci('h1', '2026-08-22')]
    expect(canClaimDay([daily, archived], cs, [], '2026-08-22').ok).toBe(true)
  })
})

describe('dayCompletionRatio（归档/新建不回溯影响历史）', () => {
  it('habit archived later does not change historical ratio', () => {
    // A 创建于 8-1，8-21 归档；B 创建于 8-1 仍在册。8-15 当天 A 打卡 B 未打
    const a: Habit = {
      id: 'ha',
      name: 'A',
      frequency: { type: 'daily' },
      createdAt: '2026-08-01T00:00:00',
      archivedAt: '2026-08-21T10:00:00'
    }
    const b: Habit = {
      id: 'hb',
      name: 'B',
      frequency: { type: 'daily' },
      createdAt: '2026-08-01T00:00:00'
    }
    const cs = [ci('ha', '2026-08-15')]
    // 归档后回看 8-15：A 在当天在册（归档发生在之后）→ 仍计入 1/2
    expect(dayCompletionRatio([a, b], cs, '2026-08-15')).toBeCloseTo(0.5)
  })

  it('day after archive excludes the habit', () => {
    const a: Habit = {
      id: 'ha',
      name: 'A',
      frequency: { type: 'daily' },
      createdAt: '2026-08-01T00:00:00',
      archivedAt: '2026-08-21T10:00:00'
    }
    const b: Habit = {
      id: 'hb',
      name: 'B',
      frequency: { type: 'daily' },
      createdAt: '2026-08-01T00:00:00'
    }
    // 8-22：A 已归档不计 → 只有 B，B 打了卡 → 100%
    expect(dayCompletionRatio([a, b], [ci('hb', '2026-08-22')], '2026-08-22')).toBe(1)
  })

  it('day before habit creation has no data (-1)', () => {
    const b: Habit = {
      id: 'hb',
      name: 'B',
      frequency: { type: 'daily' },
      createdAt: '2026-08-10T00:00:00'
    }
    expect(dayCompletionRatio([b], [], '2026-08-05')).toBe(-1)
  })

  it('all archived on that day → no data', () => {
    const a: Habit = {
      id: 'ha',
      name: 'A',
      frequency: { type: 'daily' },
      createdAt: '2026-08-01T00:00:00',
      archivedAt: '2026-08-20T00:00:00'
    }
    expect(dayCompletionRatio([a], [], '2026-08-22')).toBe(-1)
  })
})
