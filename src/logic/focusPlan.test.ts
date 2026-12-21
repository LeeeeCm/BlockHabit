import { describe, expect, it } from 'vitest'
import { nextRound, restRemaining, BREAK_MS, earnedMinutes, readPlan } from './focusPlan'
import { SESSION_TTL_MS } from './focusSession'
const start = new Date(2026, 11, 31, 23, 50).getTime()
const base = {
  startedAt: start,
  targetMs: 1500000,
  extensions: 1,
  notifiedAt: start + 1800000,
  plan: { rounds: 2, round: 1, confirmedMs: 0, finishBreak: true }
}
const end = start + 1800000
describe('专注轮次', () => {
  it('跨年轮间休息不计入实际分钟，延长只作用于当轮', () => {
    const s = nextRound(base, end)!
    expect(restRemaining(s, end)).toBe(BREAK_MS)
    expect(earnedMinutes(s, end)).toBe(30)
    expect(earnedMinutes(s, s.startedAt + 600000)).toBe(40)
    expect(earnedMinutes(s, s.startedAt + 3600000)).toBe(55)
    expect(s.notifiedAt).toBeUndefined()
    expect(nextRound(s, s.startedAt + s.targetMs)).toBeUndefined()
  })
  it('提前、回拨和过期不会切换，重复操作不推进', () => {
    expect(nextRound(base, start - 1)).toBeUndefined()
    expect(nextRound(base, end - 1)).toBeUndefined()
    expect(nextRound(base, end + SESSION_TTL_MS)).toBeUndefined()
    const s = nextRound({ ...base, plan: { ...base.plan, rounds: 4 } }, end)!
    expect(nextRound(s, end)).toBeUndefined()
    expect(restRemaining(s, start)).toBe(BREAK_MS)
  })
  it('恢复时拒绝伪造轮数和累计分钟', () => {
    const s = nextRound(base, end)!
    expect(readPlan(s.plan, s.targetMs)).toEqual(s.plan)
    for (const patch of [{ rounds: 8 }, { round: 0 }, { confirmedMs: 1 }, { confirmedMs: 1e10 }])
      expect(readPlan({ ...s.plan, ...patch }, s.targetMs)).toBeUndefined()
  })
})
