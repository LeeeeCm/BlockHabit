import { describe, it, expect } from 'vitest'
import { todayKey, dateKey, weekStart, addDays, compareTimestamps } from './dates'

describe('dates', () => {
  it('todayKey formats local date as YYYY-MM-DD', () => {
    expect(todayKey(new Date(2026, 7, 22, 23, 30))).toBe('2026-08-22')
  })

  it('dateKey pads month and day', () => {
    expect(dateKey(new Date(2026, 0, 5))).toBe('2026-01-05')
  })

  it('weekStart returns Monday 00:00 of same week', () => {
    // 2026-08-22 是周六
    const monday = weekStart(new Date(2026, 7, 22))
    expect(monday.getDay()).toBe(1)
    expect(dateKey(monday)).toBe('2026-08-17')
    expect(monday.getHours()).toBe(0)
  })

  it('weekStart of Monday is itself', () => {
    const d = new Date(2026, 7, 17)
    expect(dateKey(weekStart(d))).toBe('2026-08-17')
  })

  it('weekStart crosses month boundary', () => {
    // 2026-08-01 周六 → 周一 7-27
    expect(dateKey(weekStart(new Date(2026, 7, 1)))).toBe('2026-07-27')
  })

  it('addDays crosses month', () => {
    expect(dateKey(addDays(new Date(2026, 7, 31), 1))).toBe('2026-09-01')
    expect(dateKey(addDays(new Date(2026, 7, 1), -1))).toBe('2026-07-31')
  })
})

it('同刻偏移相等，旧非日期值仍按原字典序比较', () => {
  expect(compareTimestamps('2026-12-14T00:01:02+08:00', '2026-12-13T16:01:02Z')).toBe(0)
  expect(compareTimestamps('later-b', 'later-a')).toBeGreaterThan(0)
  expect(compareTimestamps('2026-12-14T00:01:02.001Z', '2026-12-14T00:01:02Z')).toBeGreaterThan(0)
})
