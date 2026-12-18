import { describe, it, expect } from 'vitest'
import { mergeAppState } from './merge'
import { rebuildBuilds } from '../logic/builds'
import type { CheckIn, Habit } from '../types'
import { createMockState, claim, recentDate, recentIso } from '../testSupport/mergeFixtures'
describe('mergeAppState facts merge (schema v2)', () => {
  it('preserves counter repair and milestone facts when a same-id tombstone wins', () => {
    const date = recentDate(1)
    const habit: Habit = {
      id: 'h',
      name: 'counter',
      kind: 'counter',
      targetValue: 3,
      frequency: { type: 'daily' },
      createdAt: '2026-01-01T00:00:00Z'
    }
    const live: CheckIn = {
      id: 'c',
      habitId: 'h',
      date,
      at: recentIso(1),
      value: 3,
      streakRepair: true,
      streakMilestoneAwarded: true
    }
    const tombstone: CheckIn = {
      id: 'c',
      habitId: 'h',
      date,
      at: recentIso(1),
      value: 3,
      deletedAt: new Date().toISOString()
    }
    const a = createMockState({ habits: [habit], checkIns: [live] })
    const b = createMockState({ habits: [habit], checkIns: [tombstone] })
    for (const merged of [mergeAppState(a, b), mergeAppState(b, a)]) {
      expect(merged.checkIns[0]).toMatchObject({
        deletedAt: tombstone.deletedAt,
        streakRepair: true,
        streakMilestoneAwarded: true
      })
    }
  })
  it('union merges checkIns from both devices by id or habitId+date, preserving all check-ins', () => {
    const checkIn1: CheckIn = {
      id: 'c1',
      habitId: 'h1',
      date: '2026-03-01',
      at: '2026-03-01T08:00:00.000Z',
      note: 'Morning run in park'
    }
    const checkIn2: CheckIn = {
      id: 'c2',
      habitId: 'h1',
      date: '2026-03-02',
      at: '2026-03-02T08:00:00.000Z'
    }
    const checkIn3: CheckIn = {
      id: 'c3',
      habitId: 'h2',
      date: '2026-03-01',
      at: '2026-03-01T10:00:00.000Z'
    }
    const checkIn1DuplicateId: CheckIn = {
      id: 'c1',
      habitId: 'h1',
      date: '2026-03-01',
      at: '2026-03-01T08:00:00.000Z',
      starred: true
    }
    const checkIn1DuplicateDay: CheckIn = {
      id: 'c1-remote',
      habitId: 'h1',
      date: '2026-03-01',
      at: '2026-03-01T08:05:00.000Z',
      mood: 'energetic'
    }

    const local = createMockState({ checkIns: [checkIn1, checkIn2] })
    const remote = createMockState({
      checkIns: [checkIn1DuplicateId, checkIn1DuplicateDay, checkIn3]
    })

    const merged = mergeAppState(local, remote)

    expect(merged.checkIns.length).toBe(3)
    const mergedC1 = merged.checkIns.find((c) => c.habitId === 'h1' && c.date === '2026-03-01')
    expect(mergedC1).toBeDefined()
    expect(mergedC1?.note).toBe('Morning run in park')
    expect(mergedC1?.starred).toBe(true)
    expect(mergedC1?.mood).toBe('energetic')
    expect(merged.checkIns.some((c) => c.id === 'c2')).toBe(true)
    expect(merged.checkIns.some((c) => c.id === 'c3')).toBe(true)
  })

  it('D-20261128-133: keeps a live re-check-in when it is newer than the tombstone', () => {
    const habit: Habit = {
      id: 'h-recheck',
      name: '读书',
      frequency: { type: 'daily' },
      createdAt: '2026-01-01T00:00:00.000Z'
    }
    const tombstone: CheckIn = {
      id: 'c-old',
      habitId: habit.id,
      date: '2026-11-28',
      at: '2026-11-28T08:00:00.000Z',
      deletedAt: '2026-11-28T10:00:00.000Z',
      placedBlockId: 'b-old',
      blueprintId: 'plant'
    }
    const reCheckIn: CheckIn = {
      id: 'c-new',
      habitId: habit.id,
      date: '2026-11-28',
      at: '2026-11-28T11:00:00.000Z',
      placedBlockId: 'b-new',
      blueprintId: 'plant'
    }
    const merged = mergeAppState(
      createMockState({ habits: [habit], checkIns: [tombstone, reCheckIn] }),
      createMockState({ habits: [habit] })
    )
    expect(merged.checkIns).toHaveLength(1)
    expect(merged.checkIns[0]).toMatchObject({ id: 'c-new', placedBlockId: 'b-new' })
    expect(merged.checkIns[0].deletedAt).toBeUndefined()
    expect(merged.builds.some((b) => b.id === 'b-new')).toBe(true)
    expect(merged.builds.some((b) => b.id === 'b-old')).toBe(false)
  })

  it('D-20261128-133: a newer tombstone still wins over an older live record', () => {
    const habit: Habit = {
      id: 'h-undo',
      name: '跑步',
      frequency: { type: 'daily' },
      createdAt: '2026-01-01T00:00:00.000Z'
    }
    const live: CheckIn = {
      id: 'c-live',
      habitId: habit.id,
      date: '2026-11-28',
      at: '2026-11-28T08:00:00.000Z',
      placedBlockId: 'b-live',
      blueprintId: 'plant'
    }
    const undo: CheckIn = {
      id: 'c-undo',
      habitId: habit.id,
      date: '2026-11-28',
      at: '2026-11-28T08:00:00.000Z',
      deletedAt: '2026-11-28T12:00:00.000Z',
      placedBlockId: 'b-live',
      blueprintId: 'plant'
    }
    const merged = mergeAppState(
      createMockState({ habits: [habit], checkIns: [live, undo] }),
      createMockState({ habits: [habit] })
    )
    expect(merged.checkIns).toHaveLength(1)
    expect(merged.checkIns[0].deletedAt).toBe('2026-11-28T12:00:00.000Z')
    expect(merged.builds).toHaveLength(0)
  })

  it('D-20261128-133: deleted habit tombstone filters remote resurrection', () => {
    const habit: Habit = {
      id: 'h-deleted',
      name: '旧习惯',
      frequency: { type: 'daily' },
      createdAt: '2026-01-01T00:00:00.000Z'
    }
    const remoteCheckIn: CheckIn = {
      id: 'c-remote',
      habitId: habit.id,
      date: '2026-11-20',
      at: '2026-11-20T08:00:00.000Z',
      placedBlockId: 'b-remote',
      blueprintId: 'plant'
    }
    const deletedHabits = [{ id: habit.id, deletedAt: '2026-11-21T00:00:00.000Z' }]
    const merged = mergeAppState(
      createMockState({ deletedHabits }),
      createMockState({ habits: [habit], checkIns: [remoteCheckIn] })
    )
    expect(merged.habits).toHaveLength(0)
    expect(merged.checkIns).toHaveLength(0)
    expect(merged.builds).toHaveLength(0)
    expect(merged.deletedHabits).toEqual(deletedHabits)
  })

  it('preserves multiple daily check-ins for counter habits without merging them away', () => {
    const waterHabit: Habit = {
      id: 'h_water',
      name: 'Drink water',
      kind: 'counter',
      targetValue: 2000,
      step: 250,
      unit: 'ml',
      frequency: { type: 'daily' },
      createdAt: '2026-03-01T00:00:00.000Z'
    }
    const local = createMockState({
      habits: [waterHabit],
      checkIns: [
        {
          id: 'cw1',
          habitId: 'h_water',
          date: '2026-03-01',
          at: '2026-03-01T09:00:00.000Z',
          value: 250
        },
        {
          id: 'cw2',
          habitId: 'h_water',
          date: '2026-03-01',
          at: '2026-03-01T11:00:00.000Z',
          value: 250
        }
      ]
    })
    const remote = createMockState({
      habits: [waterHabit],
      checkIns: [
        {
          id: 'cw3',
          habitId: 'h_water',
          date: '2026-03-01',
          at: '2026-03-01T14:00:00.000Z',
          value: 250
        },
        {
          id: 'cw4',
          habitId: 'h_water',
          date: '2026-03-01',
          at: '2026-03-01T17:00:00.000Z',
          value: 250
        }
      ]
    })

    const merged = mergeAppState(local, remote)
    expect(merged.checkIns).toHaveLength(4)
    expect(merged.checkIns.map((c) => c.id).sort()).toEqual(['cw1', 'cw2', 'cw3', 'cw4'])
  })

  it('keeps recorded counter increments and their tombstones after changing habit type', () => {
    const counter: Habit = {
      id: 'quantity',
      name: '读书',
      kind: 'counter',
      targetValue: 20,
      frequency: { type: 'daily' },
      createdAt: recentIso(2),
      updatedAt: recentIso(2)
    }
    const first: CheckIn = {
      id: 'first',
      habitId: counter.id,
      date: recentDate(1),
      at: recentIso(1, 8),
      value: 5
    }
    const second = {
      ...first,
      id: 'second',
      at: recentIso(1, 9),
      value: 15,
      placedBlockId: 'reward',
      blueprintId: 'plant'
    }
    const deletedAt = recentIso(1, 10)
    const older = createMockState({ habits: [counter], checkIns: [first, second] })
    const edited = createMockState({
      habits: [{ ...counter, kind: 'instant', updatedAt: recentIso(0) }],
      checkIns: [{ ...first, deletedAt }, second]
    })

    for (const result of [mergeAppState(older, edited), mergeAppState(edited, older)]) {
      expect(result.habits[0].kind).toBe('instant')
      expect(result.checkIns).toHaveLength(2)
      expect(result.checkIns.find((entry) => entry.id === 'first')?.deletedAt).toBe(deletedAt)
      expect(result.checkIns.find((entry) => entry.id === 'second')?.value).toBe(15)
      expect(result.builds.map((block) => block.id)).toEqual(['reward'])
    }
  })

  it('undo (tombstone) on one device is not resurrected by the other (deletion wins)', () => {
    const liveCheckIn: CheckIn = {
      id: 'c1',
      habitId: 'h1',
      date: recentDate(1),
      at: recentIso(1),
      placedBlockId: 'b0',
      blueprintId: 'plant'
    }
    const undoneCheckIn: CheckIn = { ...liveCheckIn, deletedAt: recentIso(0, 9) }

    // 设备 A 已撤销；设备 B 仍有这条打卡
    const local = createMockState({ checkIns: [undoneCheckIn] })
    const remote = createMockState({ checkIns: [liveCheckIn] })

    const merged = mergeAppState(local, remote)
    const c1 = merged.checkIns.find((c) => c.id === 'c1')!
    expect(c1.deletedAt).toBe(recentIso(0, 9))
    // 积木投影不再包含被撤销的块
    expect(merged.builds.filter((b) => b.id === 'b0')).toHaveLength(0)
  })

  it('index compaction on undo does not resurrect ghost blocks (projection rebuilt, not index-unioned)', () => {
    // 设备 A 建了三块后撤销中间一块：c2 带墓碑，b1 回收，b0/b2 压实为 index 0,1
    // （旧算法按 ${blueprintId}_${index} 并集会复活 3 块）
    const local = createMockState({
      checkIns: [
        {
          id: 'c1',
          habitId: 'h1',
          date: recentDate(3),
          at: recentIso(3),
          placedBlockId: 'b0',
          blueprintId: 'plant'
        },
        {
          id: 'c2',
          habitId: 'h1',
          date: recentDate(2),
          at: recentIso(2),
          placedBlockId: 'b1',
          blueprintId: 'plant',
          deletedAt: recentIso(0, 9)
        },
        {
          id: 'c3',
          habitId: 'h1',
          date: recentDate(1),
          at: recentIso(1),
          placedBlockId: 'b2',
          blueprintId: 'plant'
        }
      ]
    })
    const remote = createMockState({
      checkIns: [
        {
          id: 'c1',
          habitId: 'h1',
          date: recentDate(3),
          at: recentIso(3),
          placedBlockId: 'b0',
          blueprintId: 'plant'
        },
        {
          id: 'c2',
          habitId: 'h1',
          date: recentDate(2),
          at: recentIso(2),
          placedBlockId: 'b1',
          blueprintId: 'plant'
        },
        {
          id: 'c3',
          habitId: 'h1',
          date: recentDate(1),
          at: recentIso(1),
          placedBlockId: 'b2',
          blueprintId: 'plant'
        }
      ]
    })

    const merged = mergeAppState(local, remote)
    const plantBlocks = merged.builds.filter((b) => b.blueprintId === 'plant')
    // c2 在 A 上被撤销：最终只有 b0、b2 两块，index 连续 0..1，无幽灵块
    expect(plantBlocks.map((b) => b.id).sort()).toEqual(['b0', 'b2'])
    expect(plantBlocks.map((b) => b.index).sort((a, b) => a - b)).toEqual([0, 1])
  })

  it('merged builds equal rebuildBuilds projection (invariant)', () => {
    const local = createMockState({
      checkIns: [
        {
          id: 'c1',
          habitId: 'h1',
          date: '2026-03-01',
          at: '2026-03-01T08:00:00.000Z',
          placedBlockId: 'b0',
          blueprintId: 'plant'
        }
      ],
      dayClaims: [claim('2026-03-02', '2026-03-02T20:00:00.000Z', 'd0', 'plant')]
    })
    const remote = createMockState({
      checkIns: [
        {
          id: 'c2',
          habitId: 'h2',
          date: '2026-03-03',
          at: '2026-03-03T08:00:00.000Z',
          placedBlockId: 'b1',
          blueprintId: 'castle'
        }
      ]
    })

    const merged = mergeAppState(local, remote)
    expect(merged.builds).toEqual(rebuildBuilds(merged.checkIns, merged.dayClaims))
  })

  it('merges habits with updatedAt LWW: newest edit wins across devices', () => {
    const base = {
      id: 'h2',
      frequency: { type: 'daily' } as const,
      createdAt: '2026-01-02T00:00:00.000Z'
    }
    const localRenamed: Habit = {
      ...base,
      name: '读书（新版）',
      updatedAt: '2026-03-05T00:00:00.000Z'
    }
    const remoteOriginal: Habit = {
      ...base,
      name: 'Reading',
      updatedAt: '2026-03-01T00:00:00.000Z'
    }

    const merged = mergeAppState(
      createMockState({ habits: [localRenamed] }),
      createMockState({ habits: [remoteOriginal] })
    )
    expect(merged.habits[0].name).toBe('读书（新版）')

    // 反向：远端更新更晚 → 远端胜
    const merged2 = mergeAppState(
      createMockState({ habits: [remoteOriginal] }),
      createMockState({ habits: [localRenamed] })
    )
    expect(merged2.habits[0].name).toBe('读书（新版）')
  })

  it('merges habits without updatedAt (legacy) with local priority (backward compatible)', () => {
    const habit1: Habit = {
      id: 'h1',
      name: 'Running',
      frequency: { type: 'daily' },
      createdAt: '2026-01-01T00:00:00.000Z',
      category: 'Sport'
    }
    const habit2Local: Habit = {
      id: 'h2',
      name: 'Reading',
      frequency: { type: 'daily' },
      createdAt: '2026-01-02T00:00:00.000Z',
      pinned: true
    }
    const habit2Remote: Habit = {
      id: 'h2',
      name: 'Reading Books',
      frequency: { type: 'daily' },
      createdAt: '2026-01-02T00:00:00.000Z',
      archivedAt: '2026-02-01T00:00:00.000Z'
    }
    const habit3Remote: Habit = {
      id: 'h3',
      name: 'Meditation',
      frequency: { type: 'weekly', times: 3 },
      createdAt: '2026-02-01T00:00:00.000Z'
    }

    const merged = mergeAppState(
      createMockState({ habits: [habit1, habit2Local] }),
      createMockState({ habits: [habit2Remote, habit3Remote] })
    )

    expect(merged.habits.length).toBe(3)
    const h2 = merged.habits.find((h) => h.id === 'h2')!
    expect(h2.name).toBe('Reading') // 双方都无 updatedAt：本地优先（旧行为）
    expect(h2.pinned).toBe(true)
  })

  it('clamps custom habits with empty days array during merge (kept as workdays)', () => {
    const validHabit: Habit = {
      id: 'h1',
      name: 'Valid Custom',
      frequency: { type: 'custom', days: [1, 3] },
      createdAt: '2026-01-01T00:00:00.000Z'
    }
    const emptyCustomRemote: Habit = {
      id: 'h_empty_remote',
      name: 'Empty Remote',
      frequency: { type: 'custom', days: [] },
      createdAt: '2026-01-02T00:00:00.000Z'
    }
    const emptyCustomLocal: Habit = {
      id: 'h_empty_local',
      name: 'Empty Local',
      frequency: { type: 'custom', days: [] },
      createdAt: '2026-01-03T00:00:00.000Z'
    }

    const merged = mergeAppState(
      createMockState({ habits: [validHabit, emptyCustomLocal] }),
      createMockState({ habits: [emptyCustomRemote] })
    )

    // 空 days 的 custom 习惯被钳制保留（工作日），而非静默消失
    expect(merged.habits.length).toBe(3)
    const clampedLocal = merged.habits.find((h) => h.id === 'h_empty_local')!
    expect(clampedLocal.name).toBe('Empty Local')
    expect(clampedLocal.frequency).toEqual({ type: 'custom', days: [1, 2, 3, 4, 5] })
    const clampedRemote = merged.habits.find((h) => h.id === 'h_empty_remote')!
    expect(clampedRemote.frequency).toEqual({ type: 'custom', days: [1, 2, 3, 4, 5] })
    expect(merged.habits.find((h) => h.id === 'h1')).toBeDefined()
  })

  it('merges dayClaims by date with claimedAt/deletedAt LWW', () => {
    // 设备 A 撤销了昨天的全勤（deletedAt 晚于 claimedAt）；设备 B 仍领取
    const local = createMockState({
      dayClaims: [claim(recentDate(2), recentIso(2, 20), 'd3', 'plant')],
      deletedDayClaims: [{ date: recentDate(4), deletedAt: recentIso(4, 21) }]
    })
    const remote = createMockState({
      dayClaims: [
        claim(recentDate(4), recentIso(4, 20), 'd1', 'plant'),
        claim(recentDate(3), recentIso(3, 20), 'd2', 'plant')
      ]
    })

    const merged = mergeAppState(local, remote)
    const dates = merged.dayClaims.map((c) => c.date).sort()
    // 4 天前领取在 21:00 被撤销（晚于 20:00 领取）→ 不复活；其余保留
    expect(dates).toEqual([recentDate(3), recentDate(2)])
    expect(merged.deletedDayClaims?.some((d) => d.date === recentDate(4))).toBe(true)
  })

  it('re-claim after unclaim restores the day claim (deletedAt older than claimedAt)', () => {
    const local = createMockState({
      dayClaims: [claim(recentDate(0), recentIso(0, 22), 'd1-new', 'plant')],
      deletedDayClaims: [{ date: recentDate(0), deletedAt: recentIso(0, 21) }]
    })
    const remote = createMockState({})

    const merged = mergeAppState(local, remote)
    expect(merged.dayClaims.some((c) => c.date === recentDate(0))).toBe(true)
  })

  it('keeps all settings fields (local priority, remote fallback)', () => {
    const local = createMockState({
      settings: { theme: 'dark', language: 'zh', soundMaterial: 'walnut', enableGentleDecay: false }
    })
    const remote = createMockState({
      settings: { theme: 'light', language: 'en', enableGyroscope: true, soundMaterial: 'metal' }
    })

    const merged = mergeAppState(local, remote)
    expect(merged.settings.theme).toBe('dark') // 本地优先
    expect(merged.settings.soundMaterial).toBe('walnut') // 本地保留
    expect(merged.settings.enableGentleDecay).toBe(false) // 本地保留（旧实现会丢）
    expect(merged.settings.enableGyroscope).toBe(true) // 远端字段回填（旧实现会丢）
  })

  it('merges repairBricks with math.max', () => {
    const local1 = createMockState({ repairBricks: 1 })
    const remote1 = createMockState({ repairBricks: 2 })
    expect(mergeAppState(local1, remote1).repairBricks).toBe(2)

    const local2 = createMockState({ repairBricks: 2 })
    const remote2 = createMockState({ repairBricks: 0 })
    expect(mergeAppState(local2, remote2).repairBricks).toBe(2)
  })

  it('F8：修复积木月份键合并取较近的一个（额度结算不丢）', () => {
    const local = createMockState({ repairBricks: 1, repairBrickMonth: '2026-10' })
    const remote = createMockState({ repairBricks: 3, repairBrickMonth: '2026-11' })
    const merged = mergeAppState(local, remote)
    expect(merged.repairBricks).toBe(3)
    expect(merged.repairBrickMonth).toBe('2026-11')
  })

  it('F8：只有一侧有月份键时保留该侧', () => {
    const local = createMockState({ repairBricks: 2 })
    const remote = createMockState({ repairBricks: 2, repairBrickMonth: '2026-11' })
    expect(mergeAppState(local, remote).repairBrickMonth).toBe('2026-11')
  })
})
