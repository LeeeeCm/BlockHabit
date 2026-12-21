import { scanHabitReminder } from './reminderScheduler'
import { canClaimDay } from './checkin'
import { it, expect } from 'vitest'
import {
  isHabitDueOnDay,
  habitDoneOnDay,
  habitMetOnDay,
  dayCompletionRatio,
  dueHabits
} from './checkin'
import { currentStreak, bestStreak, currentStreakWithResilience } from './streak'
import { parseKey } from './dates'
import { habitFixture, checkInAtNoonUtc as entry, emptyArchive } from '../testSupport/fixtures'
import { parseHabitsCsv, parseHabitsJson } from './habitImport'
import { prepareImport, validateState, sanitizeState } from '../storage/adapter'
import { mergeAppState } from '../sync/merge'
import { periodReview } from './periodReview'
import { repairFrequency, intervalPreview } from './habitFrequency'

const interval = { days: 2, start: '2024-02-27' }
const frequency = { type: 'daily', interval } as const
const h = habitFixture('run', '2024-01-01', { frequency })
const days = ['2024-02-27', '2024-02-29', '2024-03-02', '2024-03-04']
const checks = days.map((day) => entry(h.id, day))
it('从起始日隔天，跨闰日、周末与跨年，补签不改变锚点', () => {
  expect(intervalPreview(interval, '2024-02-25')).toEqual(days.slice(0, 3))
  expect(intervalPreview(interval, '2024-02-28')).toEqual(days.slice(1))
  expect(intervalPreview({ start: '2026-12-31', days: 3 }, '2027-01-01')).toEqual([
    '2027-01-03',
    '2027-01-06',
    '2027-01-09'
  ])
  expect(days.every((d) => isHabitDueOnDay(h, d))).toBe(true)
  expect(isHabitDueOnDay(h, '2024-02-25')).toBe(false)
  expect(isHabitDueOnDay(h, '2024-03-03')).toBe(false)
})
it('休息不计应做、不触发提醒，也不涂亮热图', () => {
  const day = '2024-03-03'
  expect(dueHabits([h], day)).toEqual([])
  expect(habitMetOnDay(h, checks, day)).toBe(true)
  expect(habitDoneOnDay(h, checks, day)).toBe(false)
  expect(dayCompletionRatio([h], checks, day)).toBe(-1)
  expect(periodReview([h], checks, '2024-03-04', 'month', 0).current).toMatchObject({
    due: 2,
    met: 2
  })
})
it('连胜只计算计划日，遗漏不顺延，休息日额外打卡不增加连胜', () => {
  const extra = entry('run', '2024-03-03')
  expect(currentStreak(h, checks, parseKey('2024-03-06'))).toBe(4)
  expect(bestStreak(h, [...checks, extra])).toBe(4)
  const missed = [checks[0], checks[1], extra, checks[3]]
  expect(currentStreak(h, missed, parseKey('2024-03-04'))).toBe(1)
  expect(bestStreak(h, missed)).toBe(2)
  expect(currentStreakWithResilience(h, missed, parseKey('2024-03-04'))).toMatchObject({
    streak: 3,
    protectedContinuation: true
  })
  expect(
    currentStreak(
      { ...h, kind: 'counter', targetValue: 5 },
      checks.map((c, i) => ({ ...c, value: i === 1 ? 4 : 5 })),
      parseKey('2024-03-04')
    )
  ).toBe(2)
})
it('间隔经过存档与同步保留，旧数据读取为每天，错误日期拒绝导入，本地修复保留习惯', () => {
  const state = emptyArchive({ habits: [h] })
  expect(prepareImport(state)?.habits[0].frequency).toEqual(frequency)
  expect(mergeAppState(state, emptyArchive()).habits[0].frequency).toEqual(frequency)
  expect(repairFrequency({ type: 'daily' })).toEqual({ type: 'daily' })
  for (const i of [
    { ...interval, days: 0 },
    { ...interval, days: 2.5 },
    { ...interval, start: '2026-02-29' }
  ]) {
    const bad = { ...state, habits: [{ ...h, frequency: { type: 'daily', interval: i } }] }
    expect(validateState(bad).ok).toBe(false)
    expect(sanitizeState(bad)?.habits[0].frequency).toEqual({ type: 'daily' })
  }
})
it('导入习惯列表可保留间隔', () => {
  expect(parseHabitsJson(JSON.stringify([h])).candidates[0].frequency).toEqual(frequency)
  expect(
    parseHabitsCsv('name,frequency,interval_days,start_date\nrun,interval,2,2024-02-27')
      .candidates[0].frequency
  ).toEqual(frequency)
})

it('定时提醒和全勤都跳过间隔休息日，计划日按原时间提醒', () => {
  const habit = { ...h, reminder: { start: '08:00' } }
  const scan = (day: string) =>
    scanHabitReminder({
      day,
      habit,
      now: new Date(day + 'T08:00:00'),
      metToday: habitMetOnDay(habit, [], day),
      remindersEnabled: true,
      skippedToday: false
    })
  expect(scan('2024-03-03').notify).toBeUndefined()
  expect(scan('2024-03-04').notify?.stage).toBe('start')
  expect(canClaimDay([habit], [], [], '2024-03-03')).toEqual({ ok: false, reason: 'no-habits' })
  expect(canClaimDay([habit], checks, [], '2024-03-04').ok).toBe(true)
})
