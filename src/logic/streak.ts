import { nextIntervalDay, intervalDue, intervalOf, type Interval } from './habitFrequency'
import type { CheckIn, Habit } from '../types'
import { dateKey } from './dates'
import {
  checkInIndexOf,
  counterHabitDaysOf,
  dayNumberOf,
  habitDaysOf,
  weekIndexOf,
  weekdayOf,
  type HabitDays
} from './checkInIndex'

/**
 * 连胜计算：全部基于打卡索引的「日序号」做整数运算（自 1970-01-01 起的日历天数），
 * 不再逐日分配 Date。所有循环都只在有限的打卡日表上推进 —— 任何输入（包括非法排期）
 * 都必然终止；旧实现逐日回溯，custom 习惯一旦没有合法星期就会无限回溯、卡死主线程。
 */

/** 升序表里最后一个 ≤ target 的下标（没有则 -1） */
function lastAtOrBefore(numbers: Float64Array | number[], target: number): number {
  let lo = 0
  let hi = numbers.length - 1
  let found = -1
  while (lo <= hi) {
    const mid = (lo + hi) >>> 1
    if (numbers[mid] <= target) {
      found = mid
      lo = mid + 1
    } else {
      hi = mid - 1
    }
  }
  return found
}

function hasDay(days: HabitDays, dayNo: number): boolean {
  const i = lastAtOrBefore(days.numbers, dayNo)
  return i >= 0 && days.numbers[i] === dayNo
}

/** 该日是否应执行（daily / weekly 恒为是；custom 看星期） */
function dueOn(habit: Habit, dayNo: number): boolean {
  const interval = intervalOf(habit.frequency)
  if (interval) return intervalDue(interval, dayNo)
  return habit.frequency.type !== 'custom' || habit.frequency.days.includes(weekdayOf(dayNo))
}

/**
 * 应执行日计数器：duePrefix(b) - duePrefix(a) = (a, b] 区间内的应执行日数。
 * 以 7 天为一组做前缀和（1970-01-01 是周四，故组内星期依次为四五六日一二三）；
 * prefix[k] = 组内前 k 天里的应执行日数。
 */
interface DueCounter {
  perWeek: number
  prefix: number[]
}

function dueCounterOf(days: readonly number[]): DueCounter {
  const valid = [...new Set(days)].filter((d) => Number.isInteger(d) && d >= 1 && d <= 7)
  const prefix = [0]
  for (let k = 0; k < 7; k++) prefix.push(prefix[k] + (valid.includes(weekdayOf(k)) ? 1 : 0))
  return { perWeek: valid.length, prefix }
}

function dueBetween(due: DueCounter, a: number, b: number): number {
  const weeksA = Math.floor(a / 7)
  const weeksB = Math.floor(b / 7)
  return (
    (weeksB - weeksA) * due.perWeek +
    due.prefix[b - weeksB * 7 + 1] -
    due.prefix[a - weeksA * 7 + 1]
  )
}

function dailyCurrent(days: HabitDays, todayNo: number): number {
  const nos = days.numbers
  let i = lastAtOrBefore(nos, todayNo)
  // 今天没打则从昨日起算；昨天也没打 → 0
  if (i < 0 || nos[i] < todayNo - 1) return 0
  let streak = 1
  while (i > 0 && nos[i - 1] === nos[i] - 1) {
    i--
    streak++
  }
  return streak
}

function customCurrent(days: HabitDays, due: DueCounter, todayNo: number): number {
  const nos = days.numbers
  // 今天未打卡则从昨日起算（今天还没打不算中断）
  const checkedToday = hasDay(days, todayNo)
  const startNo = checkedToday ? todayNo : todayNo - 1
  let i = lastAtOrBefore(nos, startNo)
  if (i < 0) return 0
  let streak = 0
  // cur = 下一个待检查的日子。每吸收一个打卡日 e，区间 (e, cur] 里都是没打卡的日子：
  // 其中只要夹着一个「应执行日」，连胜就在那里中断。
  let cur = startNo
  while (i >= 0) {
    const e = nos[i]
    if (dueBetween(due, e, cur) > 0) break
    streak++
    cur = e - 1
    i--
  }
  return streak
}

function weeklyCurrent(days: HabitDays, times: number, todayNo: number): number {
  if (!(times > 0)) return 0
  let week = weekIndexOf(todayNo)
  // 本周未达标不计但不中断（连胜按「有打卡的天数」计，同一天多条只算一天）
  if ((days.weekDayCounts.get(week) ?? 0) < times) week--
  let streak = 0
  // 每推进一周都要求该周确有打卡，循环必然在有打卡的周数内结束
  while ((days.weekDayCounts.get(week) ?? 0) >= times) {
    streak++
    week--
  }
  return streak
}

// 仅遍历有记录的日序号，跳过计划外记录。今天还没结束，不算漏打。
function intervalRun(days: HabitDays, interval: Interval, todayNo: number, best = false) {
  const start = dayNumberOf(interval.start)
  const step = interval.days
  let expected = start + Math.floor((todayNo - start) / step) * step
  if (expected === todayNo && !hasDay(days, todayNo)) expected -= step
  let run = 0,
    longest = 0
  for (let i = lastAtOrBefore(days.numbers, todayNo); i >= 0; i--) {
    const n = days.numbers[i]
    if (n < start) break
    if ((n - start) % step !== 0) continue
    if (n !== expected) {
      if (!best) break
      run = 0
    }
    run++
    longest = Math.max(longest, run)
    expected = n - step
  }
  return longest
}

function streakAt(habit: Habit, days: HabitDays, todayNo: number): number {
  if (days.keys.length === 0) return 0
  const interval = intervalOf(habit.frequency)
  if (interval) return intervalRun(days, interval, todayNo)
  if (habit.frequency.type === 'daily') return dailyCurrent(days, todayNo)
  if (habit.frequency.type === 'custom') {
    const due = dueCounterOf(habit.frequency.days)
    // 没有任何合法星期 = 永远不应执行：与空 days 同口径返回 0
    return due.perWeek === 0 ? 0 : customCurrent(days, due, todayNo)
  }
  return weeklyCurrent(days, habit.frequency.times, todayNo)
}

function todayNumberOf(today: Date): number {
  return dayNumberOf(dateKey(today))
}

function streakDaysOf(checkIns: CheckIn[], habit: Habit): HabitDays {
  const index = checkInIndexOf(checkIns)
  return habit.kind === 'counter'
    ? counterHabitDaysOf(index, habit.id, habit.targetValue ?? 1)
    : habitDaysOf(index, habit.id)
}

export function currentStreak(habit: Habit, checkIns: CheckIn[], today: Date): number {
  return streakAt(habit, streakDaysOf(checkIns, habit), todayNumberOf(today))
}
export interface StreakStatus {
  streak: number
  /** 是否处于温和休整期 (允许今日打卡接续) */
  inRestPeriod: boolean
  missedDays: number
  /** 昨日休整、今日打卡已接续：UI 可展示"连胜保护"反馈 */
  protectedContinuation?: boolean
}

/**
 * 带温和抗断卡风化韧性机制的连胜计算 (Gentle Decay):
 * 用户偶发遗漏 1 天时进入温和休整期，不立即残酷清零，保护用户自律成就感
 */
export function currentStreakWithResilience(
  habit: Habit,
  checkIns: CheckIn[],
  today: Date,
  enableGentleDecay: boolean = true
): StreakStatus {
  const todayNo = todayNumberOf(today)
  const days = streakDaysOf(checkIns, habit)
  const classic = (): StreakStatus => {
    const streak = streakAt(habit, days, todayNo)
    return { streak, inRestPeriod: false, missedDays: 0 }
  }
  if (!enableGentleDecay) return classic()
  if (days.keys.length === 0) return { streak: 0, inRestPeriod: false, missedDays: 0 }

  // 按上一次应执行日判定。间隔习惯按周期回溯，休息日不算遗漏。
  const interval = intervalOf(habit.frequency)
  const step = interval?.days ?? 1
  const nextDue = interval ? nextIntervalDay(interval, todayNo) : todayNo
  const yesterdayNo = nextDue - step
  const dayBeforeNo = yesterdayNo - step
  const doneToday = nextDue === todayNo && hasDay(days, todayNo)
  const missedYesterday = dueOn(habit, yesterdayNo) && !hasDay(days, yesterdayNo)
  const doneDayBefore = !dueOn(habit, dayBeforeNo) || hasDay(days, dayBeforeNo)

  // 场景 A: 今日已打卡，昨日休整，前天有打卡 -> 成功接续连胜 pastStreak + 1（可见的韧性保护）
  if (doneToday && missedYesterday && doneDayBefore) {
    const pastStreak = streakAt(habit, days, dayBeforeNo)
    if (pastStreak > 0) {
      return {
        streak: pastStreak + 1,
        inRestPeriod: false,
        missedDays: 0,
        protectedContinuation: true
      }
    }
  }

  // 场景 B: 今日未打卡，昨日休整，前天有打卡 -> 处于休整期，展示受保护的 pastStreak
  if (!doneToday && missedYesterday && doneDayBefore) {
    const pastStreak = streakAt(habit, days, dayBeforeNo)
    if (pastStreak > 0) return { streak: pastStreak, inRestPeriod: true, missedDays: 1 }
  }

  return classic()
}
/** 连续领块天数（每日打卡领块的连击）：今日未领从昨日起算，断日清零 */
export function dayClaimStreak(dayClaims: string[], today: Date): number {
  const nos = Float64Array.from(
    [...new Set(dayClaims.map(dayNumberOf))].filter((n) => !Number.isNaN(n)).sort((a, b) => a - b)
  )
  return dailyCurrent(
    { keys: [], numbers: nos, weekCounts: new Map(), weekDayCounts: new Map() },
    todayNumberOf(today)
  )
}

export function bestStreak(habit: Habit, checkIns: CheckIn[]): number {
  const days = streakDaysOf(checkIns, habit)
  const nos = days.numbers
  if (nos.length === 0) return 0
  const interval = intervalOf(habit.frequency)
  if (interval) return intervalRun(days, interval, nos[nos.length - 1], true)

  if (habit.frequency.type === 'custom') {
    const due = dueCounterOf(habit.frequency.days)
    // 没有任何合法星期 = 永远不应执行：与空 days 同口径返回 0
    if (due.perWeek === 0) return 0
    let best = 1
    let run = 1
    for (let i = 1; i < nos.length; i++) {
      // 两个打卡日之间（严格开区间）夹着应执行日 → 从后一个重新起算
      run = dueBetween(due, nos[i - 1], nos[i] - 1) > 0 ? 1 : run + 1
      if (run > best) best = run
    }
    return best
  }

  if (habit.frequency.type === 'weekly') {
    const times = habit.frequency.times
    if (!(times > 0)) return 0
    const weeks = [...days.weekDayCounts.keys()].sort((a, b) => a - b)
    // 统计每周有打卡的天数，找最长连续达标周段
    let best = 0
    let run = 0
    let prev: number | null = null
    for (const w of weeks) {
      const met = (days.weekDayCounts.get(w) ?? 0) >= times
      run = met ? (prev !== null && w === prev + 1 ? run + 1 : 1) : 0
      if (run > best) best = run
      prev = w
    }
    return best
  }

  let best = 1
  let run = 1
  for (let i = 1; i < nos.length; i++) {
    run = nos[i - 1] === nos[i] - 1 ? run + 1 : 1
    if (run > best) best = run
  }
  return best
}
