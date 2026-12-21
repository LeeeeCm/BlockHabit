import type { HabitFrequency } from '../types'
import { addDays, dateKey, parseKey } from './dates'
import { dayNumberOf } from './checkInIndex'

export type Interval = NonNullable<Extract<HabitFrequency, { type: 'daily' }>['interval']>
export const MAX_INTERVAL_DAYS = 365

export function validInterval(raw: unknown): raw is Interval {
  if (!raw || typeof raw !== 'object') return false
  const { days, start } = raw as Interval
  return (
    Number.isInteger(days) &&
    days >= 2 &&
    days <= MAX_INTERVAL_DAYS &&
    typeof start === 'string' &&
    /^[1-9]\d{3}-\d{2}-\d{2}$/.test(start) &&
    dateKey(parseKey(start)) === start
  )
}

export function intervalOf(f: HabitFrequency) {
  return f.type === 'daily' ? f.interval : undefined
}

export function intervalDue(interval: Interval, no: number) {
  const distance = no - dayNumberOf(interval.start)
  return distance >= 0 && distance % interval.days === 0
}

export function nextIntervalDay(interval: Interval, no: number) {
  const start = dayNumberOf(interval.start)
  const cycles = Math.max(0, Math.ceil((no - start) / interval.days))
  return start + cycles * interval.days
}

export function intervalPreview(interval: Interval, day: string) {
  if (!validInterval(interval)) return []
  const offset = nextIntervalDay(interval, dayNumberOf(day)) - dayNumberOf(day)
  return [0, 1, 2].map((i) => dateKey(addDays(parseKey(day), offset + i * interval.days)))
}

/**
 * 习惯排期（frequency）的合法性与修复：严格校验、宽松读档、同步合并共用同一套规则。
 *
 * 原则：同步 / 读档应是「尽力修复」而不是「无声消失」——
 * 坏档通常源于旧版本客户端或中断写入，丢掉一个习惯比修好一个字段代价大得多。
 * 但 custom 习惯的 days 里只要还留着一个非法星期，currentStreak 就会无限回溯、卡死主线程，
 * 所以修复必须是「只认 1..7 的整数」，而不是只兜底空数组。
 */

/** ISO 星期：1=周一 … 7=周日 */
export function isValidWeekday(d: unknown): d is number {
  return typeof d === 'number' && Number.isInteger(d) && d >= 1 && d <= 7
}

const FALLBACK_DAYS = [1, 2, 3, 4, 5]

/** custom days：去重保序、只留合法星期；一个都不剩则回落到工作日 */
export function repairCustomDays(days: unknown): number[] {
  const valid: number[] = []
  if (Array.isArray(days)) {
    for (const d of days) if (isValidWeekday(d) && !valid.includes(d)) valid.push(d)
  }
  return valid.length > 0 ? valid : [...FALLBACK_DAYS]
}

/**
 * 修复一条排期记录；非对象原样返回（调用方决定是否丢弃整个习惯）。
 * - custom：days 按 repairCustomDays 归一；
 * - weekly：times 缺失 / 非有限 / ≤0 时回落为每周 1 次。
 */
export function repairFrequency(frequency: unknown): unknown {
  if (typeof frequency !== 'object' || frequency === null) return frequency
  const f = frequency as Record<string, unknown>
  if (f.type === 'daily' && f.interval !== undefined && !validInterval(f.interval))
    return { type: 'daily' }
  if (f.type === 'custom') return { ...f, days: repairCustomDays(f.days) }
  if (f.type === 'weekly') {
    const t = f.times
    return typeof t === 'number' && Number.isFinite(t) && t > 0 ? f : { ...f, times: 1 }
  }
  return frequency
}
