import type { CheckIn, Habit } from '../types'
import {
  checkInIndexOf,
  liveCheckInsOf,
  liveCheckInsOn,
  type CheckInIndex
} from '../logic/checkInIndex'
import { weekCountFor } from '../logic/checkin'

export interface HabitCheckInSlice {
  todayCheckIns: CheckIn[]
  todayCheckIn: CheckIn | undefined
  counterVal: number
  weekCount: number
}

interface CacheEntry {
  /** 建立缓存时依据的打卡索引：同一索引 = 本习惯的事实没变 */
  index: CheckInIndex
  rawCheckIns: CheckIn[]
  slice: HabitCheckInSlice
  day: string
  kind?: string
  frequencyType: string
}

const sliceCache = new Map<string, CacheEntry>()

/**
 * 清空选择器缓存（供测试重置与全局重置使用）
 */
export function clearHabitSliceCache(): void {
  sliceCache.clear()
}

function checkInItemsEqual(a: CheckIn, b: CheckIn): boolean {
  if (a === b) return true
  return (
    a.id === b.id &&
    a.habitId === b.habitId &&
    a.date === b.date &&
    a.value === b.value &&
    a.actualMinutes === b.actualMinutes &&
    a.note === b.note &&
    a.mood === b.mood &&
    a.moodNote === b.moodNote &&
    Boolean(a.starred) === Boolean(b.starred) &&
    a.deletedAt === b.deletedAt &&
    a.placedBlockId === b.placedBlockId &&
    a.blueprintId === b.blueprintId &&
    a.at === b.at
  )
}

/**
 * 针对指定习惯在指定日期的切片选择器（带内容等价缓存）：
 * 只要本习惯的打卡事实未发生变动，无论整表其他习惯如何打卡，均返回上一轮缓存的同一个对象引用。
 * 配合 zustand 默认的 Object.is 比较，达成"无关打卡零重渲染"。
 *
 * 全部查询走打卡索引：每次 store 变化、每个习惯行都不再 filter 整张表。
 */
export function selectHabitCheckInSlice(
  checkIns: CheckIn[],
  habit: Habit,
  day: string
): HabitCheckInSlice {
  const habitId = habit.id
  const index = checkInIndexOf(checkIns)
  const cached = sliceCache.get(habitId)

  if (
    cached &&
    cached.day === day &&
    cached.kind === habit.kind &&
    cached.frequencyType === habit.frequency.type
  ) {
    // 同一个索引对象（同一数组引用且长度未变）：本习惯的事实必然未变，直接命中
    if (cached.index === index) return cached.slice
    const raw = liveCheckInsOf(index, habitId)
    const prevRaw = cached.rawCheckIns
    if (prevRaw.length === raw.length) {
      let identical = true
      for (let i = 0; i < prevRaw.length; i++) {
        if (!checkInItemsEqual(prevRaw[i], raw[i])) {
          identical = false
          break
        }
      }
      if (identical) return cached.slice
    }
  }

  const todayCheckIns = liveCheckInsOn(index, habitId, day)
  const todayCheckIn = todayCheckIns[todayCheckIns.length - 1]
  const counterVal =
    habit.kind === 'counter' ? todayCheckIns.reduce((sum, c) => sum + (c.value ?? 0), 0) : 0
  const weekCount = habit.frequency.type === 'weekly' ? weekCountFor(checkIns, habitId, day) : 0

  const slice: HabitCheckInSlice = {
    todayCheckIns,
    todayCheckIn,
    counterVal,
    weekCount
  }

  sliceCache.set(habitId, {
    index,
    rawCheckIns: liveCheckInsOf(index, habitId),
    slice,
    day,
    kind: habit.kind,
    frequencyType: habit.frequency.type
  })

  return slice
}
