import { describe, expect, it } from 'vitest'
import { compareTimestamps } from '../logic/dates'
import { loadAndMigrate, prepareImport, validateState } from '../storage/adapter'
import { mergeAppState } from './merge'
import type { AppState, CheckIn, Habit } from '../types'

const day = '2099-03-01'
const zero = day + 'T00:00:00.000Z'
const end = '2099-02-28T24:00:00.000Z'
const two = day + 'T10:00:00+08:00'
const three = day + 'T03:00:00.000Z'
const invalid = day + 'T06:xx:00.000Z'
const badCalendar = '2099-02-29T12:00:00.000Z'
const six = day + 'T06:00:00Z'
const h: Habit = {
  id: 'h',
  name: 'base',
  createdAt: zero,
  kind: 'instant',
  frequency: { type: 'daily' }
}
const fact: CheckIn = {
  id: 'one',
  habitId: 'h',
  date: day,
  at: zero,
  placedBlockId: 'brick',
  blueprintId: 'plant',
  bonus: true
}
function state(patch: Partial<AppState> = {}): AppState {
  return {
    schemaVersion: 2,
    habits: [h],
    checkIns: [],
    builds: [],
    dayClaims: [],
    activeBlueprintId: 'plant',
    completedBlueprintIds: [],
    settings: { theme: 'light', language: 'zh' },
    ...patch
  }
}
function prepared(patch: Partial<AppState>): AppState {
  const raw = state(patch)
  expect(validateState(raw).ok).toBe(true)
  const imported = prepareImport(JSON.parse(JSON.stringify(raw)))
  expect(imported).not.toBeNull()
  return imported!
}
function permutations<T>(v: T[]): T[][] {
  return !v.length
    ? [[]]
    : v.flatMap((x, i) => permutations(v.filter((_, j) => i !== j)).map((rest) => [x, ...rest]))
}
describe('T-086 实际读档与比较顺序', () => {
  it('拒绝坏事实时间，旧习惯的可选坏更新时间不丢整条习惯', () => {
    for (const t of [invalid, '2026-02-44T04:00:00.000Z']) {
      expect(prepareImport(state({ checkIns: [{ ...fact, at: t }] }))).toBeNull()
      expect(loadAndMigrate(state({ checkIns: [{ ...fact, at: t }] })).state?.checkIns).toEqual([])
    }
    for (const t of [invalid, {}, 3]) {
      const raw = state({ habits: [{ ...h, updatedAt: t as string }] })
      for (const s of [prepareImport(raw), loadAndMigrate(raw).state]) {
        expect(s?.habits[0].id).toBe('h')
        expect(s?.habits[0].updatedAt).toBeUndefined()
      }
    }
  })
  it('相同毫秒在任意合法表示中比较相等，包括 24:00 和日期进位', () => {
    expect(compareTimestamps(end, zero)).toBe(0)
    expect(compareTimestamps(badCalendar, day + 'T12:00:00.000Z')).toBe(0)
  })
  it('UTC、偏移、日期进位与无效文本混合时反对称、传递、同值可替换', () => {
    const values = [
      invalid,
      'zzz',
      'aaa',
      end,
      zero,
      six,
      two,
      three,
      badCalendar,
      day + 'T12:00:00.000Z',
      day + 'T00:00:00+00:00'
    ]
    for (const a of values)
      for (const b of values) {
        const ab = compareTimestamps(a, b)
        expect(Math.sign(ab) + Math.sign(compareTimestamps(b, a))).toBe(0)
        for (const c of values) {
          const bc = compareTimestamps(b, c),
            ac = compareTimestamps(a, c)
          if (ab <= 0 && bc <= 0) expect(ac, `${a} <= ${b} <= ${c}`).toBeLessThanOrEqual(0)
          if (!ab) expect(Math.sign(ac)).toEqual(Math.sign(bc))
        }
      }
    expect(compareTimestamps('zzz', two)).toBeLessThan(0)
  })
  it('三端旧习惯的不同输入排列、左右结合和重复同步都选最新有效编辑', () => {
    const all = [two, three, invalid].map((t) =>
      prepared({ habits: [{ ...h, name: t, updatedAt: t }] })
    )
    for (const [a, b, c] of permutations(all)) {
      for (const m of [
        mergeAppState(mergeAppState(a, b), c),
        mergeAppState(a, mergeAppState(b, c))
      ]) {
        expect(m.habits[0].name).toBe(three)
        expect(mergeAppState(m, m).habits).toEqual(m.habits)
      }
    }
  })
  it('严格导入能到达的时间写法在任意排列中产生同一投影与奖励', () => {
    const events = [badCalendar, zero, six].map((at, i) => ({
      ...fact,
      id: 'id' + i,
      habitId: 'h' + i,
      placedBlockId: 'b' + i,
      at,
      bonus: i === 2
    }))
    const habits = events.map((e) => ({ ...h, id: e.habitId }))
    for (const checkIns of permutations(events)) {
      const a = prepared({ habits, checkIns }),
        b = prepared({ habits })
      for (const m of [mergeAppState(a, b), mergeAppState(b, a)]) {
        expect(m.checkIns.map((e) => e.id)).toEqual(['id1', 'id2', 'id0'])
        expect(m.builds.map((e) => [e.id, e.index, e.bonus])).toEqual([
          ['b1', 0, false],
          ['b2', 1, true],
          ['b0', 2, false]
        ])
        expect(mergeAppState(m, a).builds).toEqual(m.builds)
      }
    }
  })
  it('同刻撤销与全勤墓碑双向胜出，重复同步无奖励，之后重新打卡只发一次', () => {
    const a = prepared({
      checkIns: [fact],
      dayClaims: [{ date: day, claimedAt: zero, blockId: 'daily', blueprintId: 'plant' }]
    })
    const b = prepared({
      checkIns: [{ ...fact, deletedAt: end }],
      deletedDayClaims: [{ date: day, deletedAt: end }]
    })
    const later = prepared({ checkIns: [{ ...fact, id: 'new', at: two, placedBlockId: 'next' }] })
    for (const [x, y] of [
      [a, b],
      [b, a]
    ]) {
      const m = mergeAppState(x, y)
      expect(m.checkIns[0].deletedAt).toBe(end)
      expect(m.dayClaims).toEqual([])
      expect(m.builds).toEqual([])
      expect(mergeAppState(m, a).builds).toEqual([])
      for (const fresh of [mergeAppState(m, later), mergeAppState(later, m)]) {
        expect(fresh.builds.map((z) => [z.id, z.bonus])).toEqual([['next', true]])
        expect(mergeAppState(fresh, b).builds).toEqual(fresh.builds)
      }
    }
  })
  it('同刻不同记录在双向合并时顺序相同，不依赖远端到达次序', () => {
    const a = prepared({ checkIns: [fact] })
    const b = prepared({
      checkIns: [{ ...fact, id: 'two', habitId: 'other', at: end, placedBlockId: 'second' }],
      habits: [{ ...h, id: 'other' }]
    })
    const ab = mergeAppState(a, b),
      ba = mergeAppState(b, a)
    expect(ab.checkIns).toEqual(ba.checkIns)
    expect(ab.builds).toEqual(ba.builds)
  })
})

it('旧打卡、撤销、较晚重打在六种设备顺序中都保留一次新奖励', () => {
  const a = prepared({ checkIns: [fact] })
  const b = prepared({ checkIns: [{ ...fact, deletedAt: two }] })
  const c = prepared({ checkIns: [{ ...fact, id: 'new', at: three, placedBlockId: 'later' }] })
  for (const [x, y, z] of permutations([a, b, c])) {
    const l = mergeAppState(mergeAppState(x, y), z)
    const r = mergeAppState(x, mergeAppState(y, z))
    for (const state of [l, r]) {
      expect(state.checkIns.map((e) => e.id)).toEqual(['new'])
      expect(state.builds.map((e) => [e.id, e.bonus])).toEqual([['later', true]])
      expect(mergeAppState(state, b).builds).toEqual(state.builds)
    }
  }
})
it('同刻的独立事实排序不取决于已有数组先后', () => {
  const other = { ...fact, habitId: 'h2', id: 'two', placedBlockId: 'second' }
  const a = prepared({ checkIns: [fact] })
  const b = prepared({ checkIns: [other] })
  expect(mergeAppState(a, b).checkIns).toEqual(mergeAppState(b, a).checkIns)
})
it('重复习惯墓碑跨偏移时先在适配器内保留真实最新一项', () => {
  const a = prepared({
    deletedHabits: [
      { id: 'gone', deletedAt: two },
      { id: 'gone', deletedAt: three }
    ]
  })
  expect(a.deletedHabits).toEqual([{ id: 'gone', deletedAt: three }])
})

it('只在事件比较时稳定解释无区时 ISO，日期展示不参与合并胜负', () => {
  expect(compareTimestamps(day + 'T00:00:00', zero)).toBe(0)
  expect(compareTimestamps(day, zero)).toBe(0)
})

it('同日较晚重打没有发块时不会复活已撤销奖励，含相同 ID 的导入', () => {
  const old = prepared({ checkIns: [fact] })
  const undo = prepared({ checkIns: [{ ...fact, deletedAt: two }] })
  for (const id of ['one', 'next']) {
    const retry = prepared({ checkIns: [{ id, habitId: 'h', date: day, at: three }] })
    for (const [a, b, c] of permutations([old, undo, retry])) {
      for (const m of [
        mergeAppState(mergeAppState(a, b), c),
        mergeAppState(a, mergeAppState(b, c))
      ]) {
        expect(m.checkIns[0]).toMatchObject({ id, at: three })
        expect(m.builds).toEqual([])
        expect(mergeAppState(m, old).builds).toEqual([])
      }
    }
  }
})
it('同刻全勤两端不同奖励 ID 及旧档同日重复行在换向后仍收敛', () => {
  const events = [zero, end, two].map((claimedAt, i) => ({
    date: day,
    claimedAt,
    blockId: 'b' + i,
    blueprintId: 'plant'
  }))
  const [a, b] = events.map((claim) => prepared({ dayClaims: [claim] }))
  const ab = mergeAppState(a, b),
    ba = mergeAppState(b, a)
  expect(ab.dayClaims).toEqual(ba.dayClaims)
  expect(ab.builds).toEqual(ba.builds)
  expect(ab.builds).toHaveLength(1)
  for (const dayClaims of permutations(events)) {
    const m = mergeAppState(state(), prepared({ dayClaims }))
    expect(m.dayClaims).toEqual([events[2]])
    expect(mergeAppState(m, b).builds).toEqual(m.builds)
  }
})

it('同一事实仅时间写法不同，活记录投影和双方墓碑的原文也不随方向变化', () => {
  for (const [a, b] of [
    [prepared({ checkIns: [fact] }), prepared({ checkIns: [{ ...fact, at: end }] })],
    ...[false, true].map((distinct) =>
      [zero, end].map((deletedAt, i) =>
        prepared({
          checkIns: [{ ...fact, id: distinct ? 'id' + i : fact.id, deletedAt }],
          deletedDayClaims: [{ date: day, deletedAt }]
        })
      )
    )
  ]) {
    const ab = mergeAppState(a, b),
      ba = mergeAppState(b, a)
    expect.soft(ab.builds).toEqual(ba.builds)
    expect.soft(ab.checkIns).toEqual(ba.checkIns)
    expect.soft(ab.deletedDayClaims).toEqual(ba.deletedDayClaims)
    expect.soft(mergeAppState(ab, a).checkIns).toEqual(ab.checkIns)
  }
})
