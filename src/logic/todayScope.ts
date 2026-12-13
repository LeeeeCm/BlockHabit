/**
 * 今日页「应做 / 在列 / 分类 / 完成数」的统一口径（D-20261213-001）。
 *
 * 为什么单独成模块：顶栏完成数、简报、分类胶囊、专注推荐、列表分组
 * 都必须看同一份「今日应做」集合；散落在 Today.tsx 里各自用 filter
 * 推导，就会出现「顶栏 0/3、简报 1/4」这种各说各话。这里一次算清。
 */
import type { CheckIn, Habit } from '../types'
import { dueHabits, habitMetOnDay } from './checkin'

export interface TodayScopeInput {
  /** 在册（未归档）习惯 */
  active: Habit[]
  checkIns: CheckIn[]
  /** 本地时区日期键 */
  day: string
  /** 当前筛选的分类（null = 全部） */
  selectedCategory: string | null
  /** 正在计时的习惯 id（timerStore.sessions 的键） */
  runningHabitIds: ReadonlySet<string>
}

export interface TodayScope {
  /** 今日应做的在册习惯 —— 完成度分母 */
  due: Habit[]
  /** due 中今日已达标的数量 */
  metCount: number
  /** (due ∪ running) 涉及的分类：trim 后按首次出现顺序；count 为该分类下这些习惯的数量 */
  categories: { name: string; count: number }[]
  /** selectedCategory 若仍在 categories 中则生效，否则回退 null（全部） */
  effectiveCategory: string | null
  /** 列表习惯 = (due ∪ running)，保持 active 顺序，按 effectiveCategory 过滤 */
  listed: Habit[]
  /** (due ∪ running) 的数量 —— 「全部 · N」胶囊用 */
  allCount: number
  /** 在册但既不应做也未在计时的习惯数量 */
  restingCount: number
}

export function buildTodayScope(input: TodayScopeInput): TodayScope {
  const { active, checkIns, day, selectedCategory, runningHabitIds } = input
  const due = dueHabits(active, day)
  const dueIds = new Set(due.map((h) => h.id))
  // 在列 = 今日应做 ∪ 正在计时（计时的即使休息/不应做也要留在列表，保证计时可管理）
  const inScope = active.filter((h) => dueIds.has(h.id) || runningHabitIds.has(h.id))
  const metCount = due.filter((h) => habitMetOnDay(h, checkIns, day)).length

  const categories: { name: string; count: number }[] = []
  for (const h of inScope) {
    const name = h.category?.trim()
    if (!name) continue
    const existing = categories.find((c) => c.name === name)
    if (existing) existing.count += 1
    else categories.push({ name, count: 1 })
  }

  const effectiveCategory =
    selectedCategory !== null && categories.some((c) => c.name === selectedCategory)
      ? selectedCategory
      : null
  const listed = effectiveCategory
    ? inScope.filter((h) => h.category?.trim() === effectiveCategory)
    : inScope
  const restingCount = active.length - inScope.length

  return {
    due,
    metCount,
    categories,
    effectiveCategory,
    listed,
    allCount: inScope.length,
    restingCount
  }
}
