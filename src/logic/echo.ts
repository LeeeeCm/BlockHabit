import type { CheckIn } from '../types'

/**
 * 「积木历史回响」选取（D-20261130-143）：
 * 从今日之前的有效随笔里按一年中的第几天轮换一条；Today 与 Stats 共用，避免两处公式漂移。
 */
export function pickEchoEntry(
  checkIns: CheckIn[],
  today: string,
  now: Date = new Date()
): CheckIn | null {
  const candidates = checkIns.filter((c) => !c.deletedAt && c.date < today && c.note?.trim())
  if (candidates.length === 0) return null
  const dayOfYear = Math.floor(
    (now.getTime() - new Date(now.getFullYear(), 0, 0).getTime()) / 86_400_000
  )
  return candidates[dayOfYear % candidates.length] ?? null
}

/** 回声条目距今天数（至少 1，跨时区/夏令时用本地午夜取整） */
export function echoDaysAgo(entryDate: string, today: string): number {
  const todayMs = new Date(today + 'T00:00:00').getTime()
  const entryMs = new Date(entryDate + 'T00:00:00').getTime()
  return Math.max(1, Math.round((todayMs - entryMs) / 86_400_000))
}
