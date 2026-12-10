import { checkInAtNoonUtc as ci } from '../testSupport/fixtures'
import { describe, it, expect } from 'vitest'
import { dayClaimStreak, currentStreak, bestStreak, currentStreakWithResilience } from './streak'
import { addDays, dateKey, parseKey, weekStart } from './dates'
import { isHabitDueOnDay } from './checkin'
import { mulberry32, randInt } from '../testSupport/random'
import { processEnv } from '../testSupport/env'
import { checkInIndexOf, habitDaysOf } from './checkInIndex'
import type { Habit, CheckIn } from '../types'

const daily: Habit = {
  id: 'h1',
  name: '读书',
  frequency: { type: 'daily' },
  createdAt: '2026-08-01T00:00:00.000Z'
}
const weekly2: Habit = {
  id: 'h2',
  name: '健身',
  frequency: { type: 'weekly', times: 2 },
  createdAt: '2026-08-01T00:00:00.000Z'
}
const customMWF: Habit = {
  id: 'h3',
  name: '健身房',
  frequency: { type: 'custom', days: [1, 3, 5] }, // 周一、周三、周五
  createdAt: '2026-08-01T00:00:00.000Z'
}
describe('currentStreak (daily)', () => {
  it.each<[string, string[], number]>([
    ['counts consecutive days ending today', ['2026-08-20', '2026-08-21', '2026-08-22'], 3],
    ['today missing counts from yesterday', ['2026-08-20', '2026-08-21'], 2],
    ['gap resets to the run just before today', ['2026-08-18', '2026-08-19', '2026-08-21'], 1],
    ['no check-ins → 0', [], 0]
  ])('%s', (_title, dates, expected) => {
    const records = dates.map((date) => ci('h1', date))
    expect(currentStreak(daily, records, new Date(2026, 7, 22))).toBe(expected)
  })

  it('ignores tombstoned check-ins for current and best streak', () => {
    const cs: CheckIn[] = [
      ci('h1', '2026-08-20'),
      ci('h1', '2026-08-21'),
      { ...ci('h1', '2026-08-22'), deletedAt: '2026-08-22T20:00:00.000Z' }
    ]
    expect(currentStreak(daily, cs, new Date(2026, 7, 22))).toBe(2)
    expect(bestStreak(daily, cs)).toBe(2)
  })

  it('ignores other habits check-ins', () => {
    const cs = [ci('h2', '2026-08-22')]
    expect(currentStreak(daily, cs, new Date(2026, 7, 22))).toBe(0)
  })
})

describe('currentStreak (weekly)', () => {
  it.each<[string, string[], number]>([
    [
      'counts consecutive fully-met weeks, current week counts if met',
      ['2026-08-18', '2026-08-20', '2026-08-11', '2026-08-13'],
      2
    ],
    [
      'current week in progress does not break streak',
      ['2026-08-18', '2026-08-11', '2026-08-13'],
      1
    ],
    [
      'a missed full week breaks streak',
      ['2026-08-18', '2026-08-20', '2026-08-03', '2026-08-05'],
      1
    ]
  ])('%s', (_title, dates, expected) => {
    const records = dates.map((date) => ci('h2', date))
    expect(currentStreak(weekly2, records, new Date(2026, 7, 22))).toBe(expected)
  })
})

describe('currentStreak (custom weekdays)', () => {
  it('rest days do not break streak', () => {
    // 2026-08-17(周一), 08-19(周三), 08-21(周五)
    const cs = [ci('h3', '2026-08-17'), ci('h3', '2026-08-19'), ci('h3', '2026-08-21')]
    // 周六 8-22 查看：昨天的周五已完成，周二/周四休息日不中断连击 → streak = 3
    expect(currentStreak(customMWF, cs, new Date(2026, 7, 22))).toBe(3)
  })

  it('missing a scheduled day resets streak', () => {
    // 周一未打，周三、周五打了
    const cs = [ci('h3', '2026-08-19'), ci('h3', '2026-08-21')]
    expect(currentStreak(customMWF, cs, new Date(2026, 7, 22))).toBe(2)
  })

  it('empty custom days does not hang and returns 0', () => {
    const emptyCustom: Habit = {
      id: 'h_empty',
      name: '空习惯',
      frequency: { type: 'custom', days: [] },
      createdAt: '2026-08-01T00:00:00.000Z'
    }
    const cs = [ci('h_empty', '2026-08-20')]
    expect(currentStreak(emptyCustom, cs, new Date(2026, 7, 22))).toBe(0)
    expect(bestStreak(emptyCustom, cs)).toBe(0)
  })
})

describe('bestStreak', () => {
  it('daily: finds longest historical run', () => {
    const cs = [
      ci('h1', '2026-08-01'),
      ci('h1', '2026-08-02'),
      ci('h1', '2026-08-03'),
      ci('h1', '2026-08-04'),
      ci('h1', '2026-08-10'),
      ci('h1', '2026-08-11')
    ]
    expect(bestStreak(daily, cs)).toBe(4)
  })

  it('weekly: finds longest run of met weeks', () => {
    const cs = [
      ci('h2', '2026-08-18'),
      ci('h2', '2026-08-20'),
      ci('h2', '2026-08-11'),
      ci('h2', '2026-08-13'),
      ci('h2', '2026-07-27')
    ]
    // 8-17周 met, 8-10周 met, 7-27周 只有1次未达标 → best=2
    expect(bestStreak(weekly2, cs)).toBe(2)
  })
})

describe('currentStreak / bestStreak（防御：非法排期不得死循环）', () => {
  // 旧实现对 custom 习惯逐日回溯，直到遇到「应执行日但没打卡」为止。
  // 一旦 days 里没有任何合法星期（0 / 8 / NaN…），应执行日永远不会出现 → 无限回溯、主线程卡死。
  // 这类数据能通过宽松读档（sanitizeState 只兜底空 days），所以纯函数自身必须是全函数：
  // 任何输入都在有限步内返回。
  it('custom days 没有合法星期 → 0', () => {
    const bogus: Habit = { ...customMWF, frequency: { type: 'custom', days: [0, 8, 9] } }
    const cs = [ci('h3', '2026-08-20'), ci('h3', '2026-08-21')]
    expect(currentStreak(bogus, cs, new Date(2026, 7, 22))).toBe(0)
    expect(bestStreak(bogus, cs)).toBe(0)
  })

  it('custom days 混入非法星期时只认合法的那几天', () => {
    const mixed: Habit = { ...customMWF, frequency: { type: 'custom', days: [1, 9] } } // 只有周一是执行日
    // 周一 08-17 与周三~周五 08-19~21 都打了卡：相邻打卡日之间没有漏掉的周一 → 连成一段
    const cs = [
      ci('h3', '2026-08-17'),
      ci('h3', '2026-08-19'),
      ci('h3', '2026-08-20'),
      ci('h3', '2026-08-21')
    ]
    expect(currentStreak(mixed, cs, new Date(2026, 7, 22))).toBe(4)
    // 08-05 与 08-17 之间漏了一个应执行的周一（08-10）→ 只剩后面一段
    expect(
      bestStreak(mixed, [ci('h3', '2026-08-05'), ci('h3', '2026-08-17'), ci('h3', '2026-08-19')])
    ).toBe(2)
  })

  it('weekly times <= 0 → 0（旧实现每周都算达标，无限回溯）', () => {
    const zero: Habit = { ...weekly2, frequency: { type: 'weekly', times: 0 } }
    const cs = [ci('h2', '2026-08-20')]
    expect(currentStreak(zero, cs, new Date(2026, 7, 22))).toBe(0)
  })
})

describe('温和抗断韧性（Gentle Decay）', () => {
  // 2026-10-01 周四；custom 周一/三/五
  const thursday = new Date(2026, 9, 1, 12, 0, 0)

  const ci = (id: string, date: string): CheckIn => ({
    id,
    habitId: 'x',
    date,
    at: `${date}T12:00:00.000Z`
  })

  it('custom habit: yesterday missed (due day) and today checked → continuation protected', () => {
    const custom = { ...customMWF, id: 'x' }
    // 周一 09-28 与 周五 09-25 已打卡；昨天周三 09-30 应执行但未打卡；今日周四已打卡
    const checkIns = [ci('c1', '2026-09-28'), ci('c2', '2026-09-25'), ci('c3', '2026-10-01')]
    const status = currentStreakWithResilience(
      custom,
      checkIns.map((c) => ({ ...c, habitId: 'x' })),
      thursday,
      true
    )
    expect(status.streak).toBe(3) // 接续周一的连胜（周五→周一→今日=3）
    expect(status.protectedContinuation).toBe(true)
  })

  it('custom habit: yesterday was a rest day → no protection needed', () => {
    const custom = { ...customMWF, id: 'x' }
    // 昨天周三应执行已打卡、今日周四打卡 → 正常连胜，不触发保护标记
    const checkIns = [ci('c1', '2026-09-30'), ci('c2', '2026-09-28')].map((c) => ({
      ...c,
      habitId: 'x'
    }))
    const status = currentStreakWithResilience(custom, checkIns, thursday, true)
    expect(status.streak).toBe(2)
    expect(status.protectedContinuation).toBeUndefined()
  })

  it('daily habit: today checked after yesterday rest → protectedContinuation flagged', () => {
    const d = { ...daily, id: 'x' }
    const checkIns = [
      ci('c1', '2026-09-28'),
      ci('c2', '2026-09-27'),
      ci('c3', '2026-09-26'),
      ci('c4', '2026-10-01')
    ].map((c) => ({ ...c, habitId: 'x' }))
    // 昨日 09-30 未打卡、前日 09-29 也未打卡 → doneDayBefore=false → 不满足保护条件
    const status = currentStreakWithResilience(d, checkIns, thursday, true)
    expect(status.protectedContinuation).toBeUndefined()
    expect(status.streak).toBe(1)

    // 前日 09-29 有打卡 → 保护接续
    const protectedCheckIns = [...checkIns, ci('c5', '2026-09-29')].map((c) => ({
      ...c,
      habitId: 'x'
    }))
    const status2 = currentStreakWithResilience(d, protectedCheckIns, thursday, true)
    expect(status2.streak).toBe(5) // 前日 4 天连胜 + 今日接续
    expect(status2.protectedContinuation).toBe(true)
  })
})

// ── 参考实现：重写前的逐日回溯算法，原样保留。只对合法排期有定义。
// 连胜已改为基于打卡索引的整数运算；这些差分测试证明「新实现 ≡ 旧实现」，
// 是重构不改变任何用户可见数字的唯一证据。不要"优化"参考实现。
function refDays(habit: Habit, checkIns: CheckIn[]): Set<string> {
  const days = new Set<string>()
  for (const c of checkIns) {
    if (c.deletedAt) continue
    if (c.habitId === habit.id) days.add(c.date)
  }
  return days
}
function refWeekCount(days: Set<string>, weekStartKey: string): number {
  const start = parseKey(weekStartKey)
  let n = 0
  for (let i = 0; i < 7; i++) if (days.has(dateKey(addDays(start, i)))) n++
  return n
}
const refWeekOf = (day: string) => dateKey(weekStart(parseKey(day)))

function refCurrentStreak(habit: Habit, checkIns: CheckIn[], today: Date): number {
  const days = refDays(habit, checkIns)
  if (days.size === 0) return 0
  if (habit.frequency.type === 'daily') {
    let streak = 0
    let d = new Date(today)
    if (!days.has(dateKey(d))) d = addDays(d, -1)
    while (days.has(dateKey(d))) {
      streak++
      d = addDays(d, -1)
    }
    return streak
  }
  if (habit.frequency.type === 'custom') {
    if (!habit.frequency.days || habit.frequency.days.length === 0) return 0
    let streak = 0
    let d = new Date(today)
    if (!days.has(dateKey(d))) d = addDays(d, -1)
    for (;;) {
      const k = dateKey(d)
      if (days.has(k)) streak++
      else if (isHabitDueOnDay(habit, k)) break
      d = addDays(d, -1)
    }
    return streak
  }
  const times = habit.frequency.times
  let streak = 0
  let week = refWeekOf(dateKey(today))
  if (refWeekCount(days, week) < times) week = dateKey(addDays(parseKey(week), -7))
  while (refWeekCount(days, week) >= times) {
    streak++
    week = dateKey(addDays(parseKey(week), -7))
  }
  return streak
}

function refBestStreak(habit: Habit, checkIns: CheckIn[]): number {
  const days = refDays(habit, checkIns)
  if (days.size === 0) return 0
  if (habit.frequency.type === 'daily') {
    const sorted = [...days].sort()
    let best = 1
    let run = 1
    for (let i = 1; i < sorted.length; i++) {
      run = dateKey(addDays(parseKey(sorted[i - 1]), 1)) === sorted[i] ? run + 1 : 1
      if (run > best) best = run
    }
    return best
  }
  if (habit.frequency.type === 'custom') {
    if (!habit.frequency.days || habit.frequency.days.length === 0) return 0
    const sorted = [...days].sort()
    let best = 1
    let run = 0
    let cur = parseKey(sorted[0])
    const last = parseKey(sorted[sorted.length - 1])
    while (cur <= last) {
      const k = dateKey(cur)
      if (days.has(k)) {
        run++
        if (run > best) best = run
      } else if (isHabitDueOnDay(habit, k)) {
        run = 0
      }
      cur = addDays(cur, 1)
    }
    return Math.max(best, run)
  }
  const times = habit.frequency.times
  const counts = new Map<string, number>()
  for (const day of days) {
    const w = refWeekOf(day)
    counts.set(w, (counts.get(w) ?? 0) + 1)
  }
  const weeks = [...counts.keys()].sort()
  let best = 0
  let run = 0
  let prev: string | null = null
  for (const w of weeks) {
    const met = (counts.get(w) ?? 0) >= times
    const consecutive = prev !== null && dateKey(addDays(parseKey(w), -7)) === prev
    run = met ? (consecutive ? run + 1 : 1) : 0
    if (run > best) best = run
    prev = w
  }
  return best
}

function refResilience(
  habit: Habit,
  checkIns: CheckIn[],
  today: Date,
  enable: boolean
): ReturnType<typeof currentStreakWithResilience> {
  const classic = () => ({
    streak: refCurrentStreak(habit, checkIns, today),
    inRestPeriod: false as const,
    missedDays: 0
  })
  if (!enable) return classic()
  const days = refDays(habit, checkIns)
  if (days.size === 0) return { streak: 0, inRestPeriod: false, missedDays: 0 }
  const todayStr = dateKey(today)
  const dYesterday = addDays(new Date(today), -1)
  const dDayBefore = addDays(new Date(today), -2)
  const doneToday = days.has(todayStr)
  const missedYesterday =
    isHabitDueOnDay(habit, dateKey(dYesterday)) && !days.has(dateKey(dYesterday))
  const dueDayBefore = isHabitDueOnDay(habit, dateKey(dDayBefore))
  const doneDayBefore = !dueDayBefore || days.has(dateKey(dDayBefore))
  if (doneToday && missedYesterday && doneDayBefore) {
    const past = refCurrentStreak(habit, checkIns, dDayBefore)
    if (past > 0)
      return { streak: past + 1, inRestPeriod: false, missedDays: 0, protectedContinuation: true }
  }
  if (!doneToday && missedYesterday && doneDayBefore) {
    const past = refCurrentStreak(habit, checkIns, dDayBefore)
    if (past > 0) return { streak: past, inRestPeriod: true, missedDays: 1 }
  }
  return classic()
}

function randomHabit(rand: () => number, id: string): Habit {
  const base = { id, name: id, createdAt: '2026-01-01T00:00:00.000Z' }
  const roll = rand()
  if (roll < 0.34) return { ...base, frequency: { type: 'daily' } }
  if (roll < 0.67) return { ...base, frequency: { type: 'weekly', times: randInt(rand, 1, 5) } }
  const days = [1, 2, 3, 4, 5, 6, 7].filter(() => rand() < 0.5)
  if (days.length === 0) days.push(randInt(rand, 1, 7))
  return { ...base, frequency: { type: 'custom', days } }
}

/** 150 天前 ~ 3 天后的随机打卡：含墓碑、同日重复、乱序 */
function randomCheckIns(
  rand: () => number,
  habits: Habit[],
  today: Date,
  density: number
): CheckIn[] {
  const out: CheckIn[] = []
  let n = 0
  for (let offset = 150; offset >= -3; offset--) {
    const d = dateKey(addDays(today, -offset))
    for (const h of habits) {
      if (rand() > density) continue
      const copies = rand() < 0.1 ? 2 : 1
      for (let k = 0; k < copies; k++) {
        out.push({
          id: `c${n++}`,
          habitId: h.id,
          date: d,
          at: `${d}T12:00:00.000Z`,
          deletedAt: rand() < 0.15 ? `${d}T13:00:00.000Z` : undefined
        })
      }
    }
  }
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

describe('差分测试：连胜 ≡ 逐日回溯的参考实现', () => {
  function compareAll(today: Date, rounds: number): number {
    const rand = mulberry32(20261206)
    let compared = 0
    for (let round = 0; round < rounds; round++) {
      const habits = [randomHabit(rand, 'a'), randomHabit(rand, 'b'), randomHabit(rand, 'c')]
      const checkIns = randomCheckIns(rand, habits, today, 0.15 + rand() * 0.8)
      for (const habit of habits) {
        const ctx = `round ${round} ${habit.id} ${JSON.stringify(habit.frequency)}`
        expect(currentStreak(habit, checkIns, today), ctx).toBe(
          refCurrentStreak(habit, checkIns, today)
        )
        expect(bestStreak(habit, checkIns), ctx).toBe(refBestStreak(habit, checkIns))
        expect(currentStreakWithResilience(habit, checkIns, today, true), ctx).toEqual(
          refResilience(habit, checkIns, today, true)
        )
        expect(currentStreakWithResilience(habit, checkIns, today, false), ctx).toEqual(
          refResilience(habit, checkIns, today, false)
        )
        compared++
      }
    }
    return compared
  }

  it('currentStreak / bestStreak / 韧性连胜：1200 组随机数据逐一相等', () => {
    // 2026-12-06 周日 15:30
    expect(compareAll(new Date(2026, 11, 6, 15, 30), 400)).toBe(1200)
  })

  it('跨时区（含夏令时切换周）仍然相等', () => {
    const original = processEnv?.TZ
    try {
      for (const tz of ['UTC', 'America/New_York', 'Europe/Berlin', 'Asia/Shanghai']) {
        if (!processEnv) continue
        processEnv.TZ = tz
        // 运行时切换 TZ 必须真的生效，否则下面的比对只是重复同一时区（假覆盖）
        const winterOffsets: Record<string, number> = {
          UTC: 0,
          'America/New_York': 300,
          'Europe/Berlin': -60,
          'Asia/Shanghai': -480
        }
        expect(new Date(2026, 0, 15).getTimezoneOffset(), tz).toBe(winterOffsets[tz])
        // 美国 2026-11-01 凌晨 2 点结束夏令时；取切换当周与切换日各算一遍
        compareAll(new Date(2026, 10, 1, 12, 0), 120)
        compareAll(new Date(2026, 10, 3, 9, 0), 120)
        compareAll(new Date(2026, 2, 8, 12, 0), 120) // 德国/美国 3 月 8 日开始夏令时
      }
    } finally {
      if (processEnv) {
        if (original === undefined) delete processEnv.TZ
        else processEnv.TZ = original
      }
    }
  })

  it('索引缓存不会读到过期结果：换数组 / 原地 push 后重新建表', () => {
    const habit = randomHabit(mulberry32(7), 'x')
    const cs: CheckIn[] = [ci('x', '2026-12-01'), ci('x', '2026-12-02')]
    const today = new Date(2026, 11, 2)
    expect(currentStreak(habit, cs, today)).toBeGreaterThan(0)
    cs.push(ci('x', '2026-12-03')) // 长度变化 → 缓存失效
    expect(habitDaysOf(checkInIndexOf(cs), 'x').keys).toHaveLength(3)
  })
})

describe('dayClaimStreak（连续每日打卡领块）', () => {
  it.each<[string, string[], number]>([
    ['counts consecutive claimed days ending today', ['2026-08-20', '2026-08-21', '2026-08-22'], 3],
    ['today unclaimed counts from yesterday', ['2026-08-20', '2026-08-21'], 2],
    ['gap resets', ['2026-08-19', '2026-08-21'], 1],
    ['empty → 0', [], 0],
    ['unordered input tolerated', ['2026-08-22', '2026-08-20', '2026-08-21'], 3]
  ])('%s', (_title, dates, expected) => {
    expect(dayClaimStreak(dates, new Date(2026, 7, 22))).toBe(expected)
  })
})
