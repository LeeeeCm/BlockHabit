import { describe, expect, it } from 'vitest'
import type { AppState, CheckIn } from '../types'
import { mergeAppState } from './merge'
import { normalizeState } from '../storage/adapter'
import { isPlacementTombstoned, latestTimestamps } from '../logic/showcaseTombstones'

const day = '2099-12-13'
const older = day + 'T10:00:00+08:00'
const newer = day + 'T03:00:00Z'
const event: CheckIn = {
  id: 'c',
  habitId: 'h',
  date: day,
  at: older,
  blueprintId: 'plant',
  placedBlockId: 'b'
}
function state(checkIns: CheckIn[] = [], options: Partial<AppState> = {}): AppState {
  return {
    schemaVersion: 2,
    habits: [
      { id: 'h', name: '习惯', kind: 'instant', frequency: { type: 'daily' }, createdAt: older }
    ],
    checkIns,
    builds: [],
    activeBlueprintId: 'plant',
    completedBlueprintIds: [],
    settings: { theme: 'light', language: 'zh' },
    dayClaims: [],
    ...options
  }
}
describe('偏移时间与同刻撤销', () => {
  for (const deletedAt of [newer, day + 'T02:00:00Z', older]) {
    it('撤销不早于打卡时，两端同意撤销且无积木 ' + deletedAt, () => {
      const a = state([event]),
        b = state([{ ...event, deletedAt }])
      for (const [left, right] of [
        [a, b],
        [b, a]
      ]) {
        const merged = mergeAppState(left, right)
        expect(merged.checkIns[0].deletedAt).toBe(deletedAt)
        expect(merged.builds).toEqual([])
        expect(mergeAppState(merged, a).checkIns[0].deletedAt).toBe(deletedAt)
      }
    })
  }
  it('后来重新打卡保留奖励', () => {
    const a = state([{ ...event, deletedAt: older }]),
      b = state([{ ...event, id: 'next', at: newer }])
    expect(mergeAppState(a, b).checkIns[0].id).toBe('next')
  })
  it('全勤撤销按真实时刻', () => {
    const a = state([], {
      dayClaims: [{ date: day, claimedAt: older, blockId: 'b', blueprintId: 'plant' }]
    })
    const b = state([], { deletedDayClaims: [{ date: day, deletedAt: newer }] })
    expect(mergeAppState(a, b).dayClaims).toEqual([])
    expect(mergeAppState(b, a).deletedDayClaims).toEqual(b.deletedDayClaims)
  })
  it('习惯与铭言采用较晚修改', () => {
    const a = state([], {
      foundationNotes: { plant: '旧' },
      foundationNoteUpdatedAt: { plant: older }
    })
    const b = state([], {
      foundationNotes: { plant: '新' },
      foundationNoteUpdatedAt: { plant: newer }
    })
    a.habits[0].updatedAt = older
    b.habits[0] = { ...b.habits[0], updatedAt: newer, name: '新' }
    const merged = mergeAppState(a, b)
    expect(merged.habits[0].name).toBe('新')
    expect(merged.foundationNotes?.plant).toBe('新')
  })
  it('展台较晚撤下胜出，同刻重新摆放保留', () => {
    const p = { blueprintId: 'plant', gridX: 0, gridY: 0, placedAt: older, rotation: 0 } as const
    expect(isPlacementTombstoned(p, { plant: newer })).toBe(true)
    expect(isPlacementTombstoned(p, { plant: day + 'T02:00:00Z' })).toBe(false)
    expect(latestTimestamps({ plant: older }, { plant: newer })).toEqual({ plant: newer })
  })
})
it('合并与载入都遵守自定义心境优先，保留其他元数据', () => {
  const a = state([{ ...event, moodNote: '放松', starred: true }]),
    b = state([{ ...event, mood: 'calm', note: '正文' }])
  for (const [x, y] of [
    [a, b],
    [b, a]
  ]) {
    const merged = mergeAppState(x, y)
    expect(merged.checkIns[0]).toMatchObject({ moodNote: '放松', note: '正文', starred: true })
    expect(merged.checkIns[0].mood).toBeUndefined()
  }
  const old = state([{ ...event, moodNote: '放松', mood: 'calm' }])
  expect(normalizeState(old).checkIns[0].mood).toBeUndefined()
  expect(old.checkIns[0].mood).toBe('calm')
})

it('同日跨偏移打卡的积木按实际先后压实', () => {
  const second = { ...event, id: 'later', habitId: 'h2', at: newer, placedBlockId: 'later-block' }
  const merged = mergeAppState(state([second]), state([event]))
  expect(merged.builds.map((block) => block.id)).toEqual(['b', 'later-block'])
})
