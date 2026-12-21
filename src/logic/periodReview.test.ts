import { it, expect } from 'vitest'
import { checkInAtNoonUtc as entry, habitFixture as habit } from '../testSupport/fixtures'
import { periodReview, reviewRange } from './periodReview'
it('闰月和跨年自然周采用同期，空分母不算百分比', () => {
  const { current, previous } = periodReview([], [], '2024-03-31', 'month', 0)
  expect(current.rate).toBeNull()
  expect(previous.to).toBe('2024-02-29')
  expect(reviewRange('2027-01-01', 'week', 0)).toEqual({ from: '2026-12-28', to: '2027-01-01' })
  expect(periodReview([], [], '2026-12-21', 'week', 0).previous.to).toBe('2026-12-14')
})
it('休息日不入分母，归档保留历史，量化未达标不计，撤销和补签不产生专注分钟', () => {
  const monday = '2026-12-21'
  const habits = [
    habit('a', monday, { frequency: { type: 'custom', days: [1] } }),
    habit('b', monday, { archivedAt: monday, kind: 'counter', targetValue: 5 }),
    habit('c', monday)
  ]
  const checks = [
    { ...entry('a', monday), actualMinutes: 25 },
    { ...entry('b', monday), value: 4 },
    { ...entry('c', monday), actualMinutes: 60, deletedAt: monday },
    { ...entry('c', '2026-12-22'), streakRepair: true, actualMinutes: 20 }
  ]
  const { current } = periodReview(habits, checks, '2026-12-24', 'week', 0)
  expect(current).toMatchObject({ met: 2, due: 6, minutes: 25, rate: 33 })
  expect(current.suggestion?.[0].id).toBe('c')
  expect(current.suggestion?.[1]).toBe(2)
})
it('跨月周配额只归到周日所在月份，不把配额满后的免做日当作打卡', () => {
  const h = habit('w', '2026-01-01', { frequency: { type: 'weekly', times: 1 } })
  const checks = [entry('w', '2026-12-30')]
  const { current, previous } = periodReview([h], checks, '2027-01-03', 'month', 0)
  expect(current.due).toBe(0)
  expect(current.weekly).toEqual([{ week: '2026-12-28', name: 'w', met: 1, goal: 1 }])
  expect(previous.weekly.every((x) => x.met === 0)).toBe(true)
})

it('月趋势按完整自然月回看，当前月只算至今天，跨年无数据保留空值', () => {
  const { trend } = periodReview(
    [habit('a', '2026-12-31')],
    [entry('a', '2026-12-31')],
    '2027-01-02',
    'month',
    0
  )
  expect(trend.map((m) => m.rate)).toEqual([null, null, null, null, 100, 0])
  expect(trend[4].month).toBe('2026-12')
})
