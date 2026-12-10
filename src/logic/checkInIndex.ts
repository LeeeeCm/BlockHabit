import type { CheckIn } from '../types'

/**
 * 打卡事实索引：按「习惯 × 本地日期」单遍建表，让达标判定 / 连胜 / 热图做 O(1) 查询。
 *
 * 为什么需要：`habitMetOnDay`、`weekCountFor`、`currentStreak` 过去每次调用都把整张
 * checkIns 表 filter 一遍。统计页热图是「每个习惯 × 91 格 × 全表扫描」——
 * 20 个习惯 / 1 万条记录就是约 1800 万次谓词调用，页面一打开就卡住，且随历史无限变慢。
 * 建一次索引后同样的工作量是「一次 O(n) + 常数级查表」。
 *
 * 缓存约定（务必遵守）：索引按「数组引用 + 长度」记忆，依赖 store 的不可变更新约定 ——
 * 打卡变化时替换整个数组（zustand set 的既有写法），而不是原地修改。
 * 传入新数组（如 liveCheckInsView 的结果）时不会命中缓存，退化为当次调用建表，仍然正确。
 */
export interface CheckInIndex {
  /** habitId → 'YYYY-MM-DD' → 当日有效打卡（保持原顺序）。内部数据，调用方只读 */
  readonly byDay: ReadonlyMap<string, ReadonlyMap<string, CheckIn[]>>
  /** habitId → 该习惯全部有效打卡（保持原顺序）。内部数据，调用方只读 */
  readonly byHabit: ReadonlyMap<string, CheckIn[]>
  /** habitId → 该习惯有效打卡的日期表；只含日期键可解析的记录 */
  readonly days: ReadonlyMap<string, HabitDays>
  readonly milestoneDays: ReadonlyMap<string, ReadonlySet<string>>
}

export interface HabitDays {
  /** 升序去重的本地日期键 */
  readonly keys: readonly string[]
  /** 与 keys 对齐的日序号（自 1970-01-01 起的日历天数，纯整数运算，不受时区 / 夏令时影响） */
  readonly numbers: Float64Array
  /** 周序号（周一起算）→ 当周有效打卡次数（一条一计，weekCountFor 口径） */
  readonly weekCounts: ReadonlyMap<number, number>
  /** 周序号（周一起算）→ 当周有打卡的天数（一天一计，连胜口径） */
  readonly weekDayCounts: ReadonlyMap<number, number>
}

const DATE_KEY_RE = /^(\d{4})-(\d{2})-(\d{2})$/
const DAY_MS = 86_400_000
const EMPTY: CheckIn[] = []
const NO_DAYS: HabitDays = {
  keys: [],
  numbers: new Float64Array(0),
  weekCounts: new Map(),
  weekDayCounts: new Map()
}

// 日期键只有几千种，而建表时每个「习惯 × 日期」都要解析一次：缓存解析结果。
// 封顶防止恶意存档用海量非法日期键撑爆内存。
const dayNoMemo = new Map<string, number>()
const DAY_NO_MEMO_MAX = 16_384

/** 'YYYY-MM-DD' → 日序号；非法键返回 NaN */
export function dayNumberOf(key: string): number {
  let no = dayNoMemo.get(key)
  if (no === undefined) {
    const m = DATE_KEY_RE.exec(key)
    no = m ? Math.round(Date.UTC(+m[1], +m[2] - 1, +m[3]) / DAY_MS) : NaN
    if (dayNoMemo.size < DAY_NO_MEMO_MAX) dayNoMemo.set(key, no)
  }
  return no
}

/** 日序号 → ISO 星期（1=周一 … 7=周日）；1970-01-01 是周四 */
export function weekdayOf(dayNo: number): number {
  return (((Math.floor(dayNo + 3) % 7) + 7) % 7) + 1
}

/** 日序号 → 周序号（周一为一周之首） */
export function weekIndexOf(dayNo: number): number {
  return Math.floor((dayNo + 3) / 7)
}

/** 单遍建表（跳过墓碑与坏元素）；一般用 checkInIndexOf 走缓存 */
export function indexCheckIns(checkIns: readonly CheckIn[]): CheckInIndex {
  const byDay = new Map<string, Map<string, CheckIn[]>>()
  const byHabit = new Map<string, CheckIn[]>()
  const milestoneDays = new Map<string, Set<string>>()
  for (const c of checkIns) {
    if (c?.streakMilestoneAwarded) {
      let dates = milestoneDays.get(c.habitId)
      if (!dates) milestoneDays.set(c.habitId, (dates = new Set()))
      dates.add(c.date)
    }
    if (!c || c.deletedAt) continue
    let perDay = byDay.get(c.habitId)
    if (!perDay) byDay.set(c.habitId, (perDay = new Map()))
    const list = perDay.get(c.date)
    if (list) list.push(c)
    else perDay.set(c.date, [c])
    const all = byHabit.get(c.habitId)
    if (all) all.push(c)
    else byHabit.set(c.habitId, [c])
  }
  const days = new Map<string, HabitDays>()
  for (const [habitId, perDay] of byDay) {
    // 合法日期键是定长零填充的，字典序即时间顺序；无法解析的键只留在 byDay 供精确查询
    const keys = [...perDay.keys()].sort()
    const numbers: number[] = []
    const weekCounts = new Map<number, number>()
    const weekDayCounts = new Map<number, number>()
    for (let i = keys.length - 1; i >= 0; i--) {
      const no = dayNumberOf(keys[i])
      if (Number.isNaN(no)) {
        keys.splice(i, 1)
        continue
      }
      numbers.push(no)
      const week = weekIndexOf(no)
      weekCounts.set(week, (weekCounts.get(week) ?? 0) + perDay.get(keys[i])!.length)
      weekDayCounts.set(week, (weekDayCounts.get(week) ?? 0) + 1)
    }
    numbers.reverse()
    days.set(habitId, {
      keys,
      numbers: Float64Array.from(numbers),
      weekCounts,
      weekDayCounts
    })
  }
  return { byDay, byHabit, days, milestoneDays }
}

const cache = new WeakMap<readonly CheckIn[], { length: number; index: CheckInIndex }>()

/**
 * 取（或建）某张打卡表的索引。同一数组引用复用上一次的结果；
 * 长度变化说明被原地 push/pop 过，此时重建。
 */
export function checkInIndexOf(checkIns: readonly CheckIn[]): CheckInIndex {
  const hit = cache.get(checkIns)
  if (hit && hit.length === checkIns.length) return hit.index
  const index = indexCheckIns(checkIns)
  cache.set(checkIns, { length: checkIns.length, index })
  return index
}

/** 某习惯的全部有效打卡（原顺序）；结果为索引内部数组，只读 */
export function liveCheckInsOf(index: CheckInIndex, habitId: string): CheckIn[] {
  return index.byHabit.get(habitId) ?? EMPTY
}

/** 某习惯某天的有效打卡；结果为索引内部数组，只读 */
export function liveCheckInsOn(index: CheckInIndex, habitId: string, day: string): CheckIn[] {
  return index.byDay.get(habitId)?.get(day) ?? EMPTY
}

/** 某习惯的有效打卡日表（升序去重）；没有记录时返回空表 */
export function habitDaysOf(index: CheckInIndex, habitId: string): HabitDays {
  return index.days.get(habitId) ?? NO_DAYS
}

const counterDaysCache = new WeakMap<
  CheckInIndex,
  Map<string, { target: number; days: HabitDays }>
>()

/** 量化习惯只计数值达标或显式补签的日期；按索引和目标缓存。 */
export function counterHabitDaysOf(
  index: CheckInIndex,
  habitId: string,
  target: number
): HabitDays {
  let byHabit = counterDaysCache.get(index)
  if (!byHabit) counterDaysCache.set(index, (byHabit = new Map()))
  const cached = byHabit.get(habitId)
  if (cached && cached.target === target) return cached.days
  const source = habitDaysOf(index, habitId)
  const perDay = index.byDay.get(habitId)
  const keys: string[] = []
  const numbers: number[] = []
  const weekCounts = new Map<number, number>()
  const weekDayCounts = new Map<number, number>()
  source.keys.forEach((key, i) => {
    const entries = perDay!.get(key)!
    if (
      !entries.some((c) => c.streakRepair) &&
      !(entries.reduce((sum, c) => sum + (c.value ?? 0), 0) >= target)
    )
      return
    const no = source.numbers[i]
    const week = weekIndexOf(no)
    keys.push(key)
    numbers.push(no)
    weekCounts.set(week, (weekCounts.get(week) ?? 0) + entries.length)
    weekDayCounts.set(week, (weekDayCounts.get(week) ?? 0) + 1)
  })
  const result = { keys, numbers: Float64Array.from(numbers), weekCounts, weekDayCounts }
  byHabit.set(habitId, { target, days: result })
  return result
}
