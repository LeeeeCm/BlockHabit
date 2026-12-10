import { describe, it, expect } from 'vitest'
import { mergeAppState } from './merge'
import { rebuildBuilds } from '../logic/builds'
import { getBlueprint } from '../logic/blueprints'
import type {
  AppState,
  CheckIn,
  DayClaim,
  Habit,
  ShowcasePlacement,
  ShowcaseSandbox
} from '../types'

function createMockState(overrides: Partial<AppState> = {}): AppState {
  return {
    schemaVersion: 2,
    habits: [],
    checkIns: [],
    builds: [],
    activeBlueprintId: 'plant',
    completedBlueprintIds: [],
    settings: { theme: 'light', language: 'zh' },
    dayClaims: [],
    deletedDayClaims: [],
    repairBricks: 0,
    showcasePlacements: [],
    foundationNotes: {},
    ...overrides
  }
}

function claim(date: string, claimedAt: string, blockId: string, blueprintId = 'plant'): DayClaim {
  return { date, claimedAt, blockId, blueprintId }
}

/** 近期日期（ISO 日期部分）：GC 会清理 90 天前的墓碑，测试夹具必须贴近当前时间 */
function recentDate(daysAgo: number): string {
  const d = new Date(Date.now() - daysAgo * 86_400_000)
  const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
  return key
}

function recentIso(daysAgo: number, hour = 8): string {
  const h = String(hour).padStart(2, '0')
  return `${recentDate(daysAgo)}T${h}:00:00.000Z`
}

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

  it('merges foundationNotes and showcasePlacements (local priority)', () => {
    const local = createMockState({
      foundationNotes: { plant: 'First plant note', tower: 'Tower local note' },
      showcasePlacements: [{ blueprintId: 'plant', gridX: 0, gridY: 0 }]
    })
    const remote = createMockState({
      foundationNotes: { tower: 'Tower remote note', castle: 'Castle note' },
      showcasePlacements: [
        { blueprintId: 'plant', gridX: 1, gridY: 1 },
        { blueprintId: 'castle', gridX: 2, gridY: 2 }
      ]
    })

    const merged = mergeAppState(local, remote)

    expect(merged.foundationNotes).toEqual({
      plant: 'First plant note',
      tower: 'Tower local note',
      castle: 'Castle note'
    })
    expect(merged.showcasePlacements?.length).toBe(2)
    const plantP = merged.showcasePlacements?.find((p) => p.blueprintId === 'plant')
    const castleP = merged.showcasePlacements?.find((p) => p.blueprintId === 'castle')
    expect(plantP?.gridX).toBe(0) // Local placement preserved
    expect(castleP?.gridX).toBe(2)
  })

  it('多沙盘按 id 合并：本地优先、远端独有沙盘追加、active 本地优先（D-20261127-127）', () => {
    const local = createMockState({
      showcasePlacements: [{ blueprintId: 'plant', gridX: 0, gridY: 0 }],
      showcaseSandboxes: [
        {
          id: 'sandbox-1',
          design: 'bloom',
          placements: [{ blueprintId: 'plant', gridX: 0, gridY: 0 }]
        },
        {
          id: 'sandbox-2',
          design: 'stone',
          placements: [{ blueprintId: 'castle', gridX: 2, gridY: 2 }]
        }
      ],
      activeSandboxId: 'sandbox-1'
    })
    const remote = createMockState({
      showcasePlacements: [],
      showcaseSandboxes: [
        {
          id: 'sandbox-1',
          design: 'moss',
          placements: [
            { blueprintId: 'plant', gridX: 5, gridY: 5 },
            { blueprintId: 'coffee', gridX: 6, gridY: 6 }
          ]
        },
        { id: 'sandbox-3', design: 'bare', placements: [] }
      ],
      activeSandboxId: 'sandbox-3'
    })

    const merged = mergeAppState(local, remote)
    expect(merged.showcaseSandboxes?.map((s) => s.id)).toEqual([
      'sandbox-1',
      'sandbox-2',
      'sandbox-3'
    ])
    const first = merged.showcaseSandboxes![0]
    expect(first.design).toBe('bloom') // 本地字段优先
    expect(first.placements.find((p) => p.blueprintId === 'plant')).toMatchObject({
      gridX: 0,
      gridY: 0
    })
    expect(first.placements.find((p) => p.blueprintId === 'coffee')).toMatchObject({
      gridX: 6,
      gridY: 6
    })
    expect(merged.activeSandboxId).toBe('sandbox-1')
    expect(merged.showcasePlacements).toEqual(first.placements)
  })

  it('合并后同一建筑只保留在一个沙盘（先出现者优先）', () => {
    const local = createMockState({
      showcaseSandboxes: [
        { id: 'sandbox-1', placements: [{ blueprintId: 'plant', gridX: 1, gridY: 1 }] },
        { id: 'sandbox-2', placements: [{ blueprintId: 'plant', gridX: 2, gridY: 2 }] }
      ],
      activeSandboxId: 'sandbox-1'
    })
    const remote = createMockState({ showcasePlacements: [] })
    const merged = mergeAppState(local, remote)
    expect(merged.showcaseSandboxes?.[0].placements.length).toBe(1)
    expect(merged.showcaseSandboxes?.[1].placements.length).toBe(0)
  })

  it('只有 legacy showcasePlacements 的一侧迁移成 sandbox-1 后参与合并', () => {
    const local = createMockState({
      showcasePlacements: [{ blueprintId: 'plant', gridX: 0, gridY: 0 }]
    })
    const remote = createMockState({
      showcaseSandboxes: [
        {
          id: 'sandbox-1',
          design: 'moss',
          placements: [{ blueprintId: 'plant', gridX: 4, gridY: 4 }]
        }
      ],
      activeSandboxId: 'sandbox-1'
    })
    const merged = mergeAppState(local, remote)
    expect(merged.showcaseSandboxes?.length).toBe(1)
    expect(merged.showcaseSandboxes?.[0].placements[0]).toMatchObject({ gridX: 0, gridY: 0 })
  })

  it('合并后超过 4 个沙盘时截断并保留 active；未知蓝图落位被丢弃', () => {
    const empty = (id: string) => ({ id, placements: [] })
    const local = createMockState({
      showcaseSandboxes: [empty('a'), empty('b'), empty('c'), empty('d')],
      activeSandboxId: 'd'
    })
    const remote = createMockState({
      showcaseSandboxes: [empty('e'), empty('f')],
      activeSandboxId: 'e'
    })
    const merged = mergeAppState(local, remote)
    expect(merged.showcaseSandboxes?.length).toBe(4)
    expect(merged.showcaseSandboxes?.some((s) => s.id === 'd')).toBe(true)
    expect(merged.activeSandboxId).toBe('d')

    const withGhost = createMockState({
      showcaseSandboxes: [
        {
          id: 'sandbox-1',
          placements: [{ blueprintId: 'ghost', gridX: 0, gridY: 0 }]
        }
      ],
      activeSandboxId: 'sandbox-1'
    })
    const mergedGhost = mergeAppState(withGhost, createMockState({ showcasePlacements: [] }))
    expect(mergedGhost.showcaseSandboxes?.[0].placements).toEqual([])
  })

  it('drops completed blueprint when undo reduces rebuilt count below full (real blueprint)', () => {
    const bp = getBlueprint('plant')
    const N = bp.blocks.length
    const mk = (i: number): CheckIn => ({
      id: `c${i}`,
      habitId: 'h1',
      date: recentDate(i + 1),
      at: recentIso(i + 1),
      placedBlockId: `b${i}`,
      blueprintId: 'plant'
    })
    // 本地：建满后撤销最后一块（墓碑）；远端：仍全部在册。双方 completed 都含 plant
    const local = createMockState({
      checkIns: Array.from({ length: N }, (_, i) =>
        i === N - 1 ? { ...mk(i), deletedAt: recentIso(0, 9) } : mk(i)
      ),
      completedBlueprintIds: ['plant']
    })
    const remote = createMockState({
      checkIns: Array.from({ length: N }, (_, i) => mk(i)),
      completedBlueprintIds: ['plant']
    })

    const merged = mergeAppState(local, remote)
    // 墓碑胜出 → 投影 N-1 块 → 退回未完成
    expect(merged.completedBlueprintIds).not.toContain('plant')
    expect(merged.builds.filter((b) => b.blueprintId === 'plant')).toHaveLength(N - 1)
  })

  it('keeps habit with equal updatedAt from local side (same-timestamp tie-break)', () => {
    const ts = '2026-03-05T00:00:00.000Z'
    const local: Habit = {
      id: 'h1',
      name: '本地名',
      frequency: { type: 'daily' },
      createdAt: ts,
      updatedAt: ts
    }
    const remote: Habit = {
      id: 'h1',
      name: '远端名',
      frequency: { type: 'daily' },
      createdAt: ts,
      updatedAt: ts
    }
    const merged = mergeAppState(
      createMockState({ habits: [local] }),
      createMockState({ habits: [remote] })
    )
    expect(merged.habits[0].name).toBe('本地名')
  })
})

/**
 * 展台删除墓碑：撤下 / 移走建筑、删除沙盘，不能被没同步过的旧设备合并回来。
 * 旧实现是「远端 ∪ 本地、本地优先」，任何删除在两轮同步后都会被撤销。
 */
describe('展台删除墓碑（撤下 / 移走 / 删沙盘不被旧设备复活）', () => {
  /** 测试夹具用的沙盘：placements 写成宽类型，方便塞带 / 不带时间戳的落位 */
  const sb = (id: string, placements: Array<Record<string, unknown>> = []): ShowcaseSandbox => ({
    id,
    placements: placements as unknown as ShowcasePlacement[]
  })
  /** 这座建筑现在陈列在哪个沙盘（没有则 null） */
  const sandboxOf = (s: AppState, blueprintId: string): string | null =>
    s.showcaseSandboxes?.find((box) => box.placements.some((p) => p.blueprintId === blueprintId))
      ?.id ?? null
  const placementOf = (s: AppState, blueprintId: string) =>
    s.showcaseSandboxes?.flatMap((box) => box.placements).find((p) => p.blueprintId === blueprintId)

  it('A 撤下一座建筑后，与仍陈列它的 B 合并（两个方向）都不会把它加回来', () => {
    const stale = createMockState({
      showcaseSandboxes: [
        sb('sandbox-1', [
          { blueprintId: 'plant', gridX: 2, gridY: 2, placedAt: '2026-12-01T10:00:00.000Z' }
        ])
      ],
      activeSandboxId: 'sandbox-1'
    })
    const tucked = createMockState({
      showcaseSandboxes: [sb('sandbox-1')],
      activeSandboxId: 'sandbox-1',
      showcaseTombstones: { plant: '2026-12-02T10:00:00.000Z' }
    })
    const onA = mergeAppState(tucked, stale)
    expect(sandboxOf(onA, 'plant')).toBeNull()
    const onB = mergeAppState(stale, onA)
    expect(sandboxOf(onB, 'plant')).toBeNull()
    // 墓碑随合并继续传播
    expect(onB.showcaseTombstones?.plant).toBe('2026-12-02T10:00:00.000Z')
  })

  it('撤下之后重新上架（落位时间不早于墓碑）保留', () => {
    const tucked = createMockState({
      showcaseSandboxes: [sb('sandbox-1')],
      activeSandboxId: 'sandbox-1',
      showcaseTombstones: { plant: '2026-12-02T10:00:00.000Z' }
    })
    const rePlaced = createMockState({
      showcaseSandboxes: [
        sb('sandbox-1', [
          { blueprintId: 'plant', gridX: 3, gridY: 3, placedAt: '2026-12-03T09:00:00.000Z' }
        ])
      ],
      activeSandboxId: 'sandbox-1'
    })
    expect(placementOf(mergeAppState(tucked, rePlaced), 'plant')).toMatchObject({
      gridX: 3,
      gridY: 3
    })
    expect(placementOf(mergeAppState(rePlaced, tucked), 'plant')).toMatchObject({
      gridX: 3,
      gridY: 3
    })
  })

  it('把建筑从沙盘 1 移到沙盘 2 后，旧设备沙盘 1 里的落位不会把它拉回去', () => {
    const stale = createMockState({
      showcaseSandboxes: [
        sb('sandbox-1', [
          { blueprintId: 'plant', gridX: 1, gridY: 1, placedAt: '2026-12-01T10:00:00.000Z' }
        ]),
        sb('sandbox-2')
      ],
      activeSandboxId: 'sandbox-1'
    })
    const moved = createMockState({
      showcaseSandboxes: [
        sb('sandbox-1'),
        sb('sandbox-2', [
          { blueprintId: 'plant', gridX: 4, gridY: 4, placedAt: '2026-12-05T10:00:00.000Z' }
        ])
      ],
      activeSandboxId: 'sandbox-2'
    })
    const onNew = mergeAppState(moved, stale)
    expect(sandboxOf(onNew, 'plant')).toBe('sandbox-2')
    expect(placementOf(onNew, 'plant')).toMatchObject({ gridX: 4, gridY: 4 })
    const onStale = mergeAppState(stale, onNew)
    expect(sandboxOf(onStale, 'plant')).toBe('sandbox-2')
  })

  it('删除沙盘后，旧设备上的同名沙盘（连同其落位）不会复活', () => {
    const stale = createMockState({
      showcaseSandboxes: [
        sb('sandbox-1'),
        sb('sandbox-2', [
          { blueprintId: 'plant', gridX: 1, gridY: 1, placedAt: '2026-12-01T10:00:00.000Z' }
        ])
      ],
      activeSandboxId: 'sandbox-2'
    })
    const removed = createMockState({
      showcaseSandboxes: [sb('sandbox-1')],
      activeSandboxId: 'sandbox-1',
      deletedSandboxes: [{ id: 'sandbox-2', deletedAt: '2026-12-02T10:00:00.000Z' }]
    })
    const onNew = mergeAppState(removed, stale)
    expect(onNew.showcaseSandboxes?.map((s) => s.id)).toEqual(['sandbox-1'])
    const onStale = mergeAppState(stale, onNew)
    expect(onStale.showcaseSandboxes?.map((s) => s.id)).toEqual(['sandbox-1'])
    expect(sandboxOf(onStale, 'plant')).toBeNull()
    expect(onStale.deletedSandboxes).toEqual([
      { id: 'sandbox-2', deletedAt: '2026-12-02T10:00:00.000Z' }
    ])
  })

  it('同一座建筑的两个落位（同一沙盘或跨沙盘）：时间戳新者胜，与谁是本地无关', () => {
    const older = createMockState({
      showcaseSandboxes: [
        sb('sandbox-1', [
          { blueprintId: 'plant', gridX: 1, gridY: 1, placedAt: '2026-12-01T10:00:00.000Z' }
        ])
      ],
      activeSandboxId: 'sandbox-1'
    })
    const newer = createMockState({
      showcaseSandboxes: [
        sb('sandbox-1', [
          { blueprintId: 'plant', gridX: 7, gridY: 7, placedAt: '2026-12-05T10:00:00.000Z' }
        ])
      ],
      activeSandboxId: 'sandbox-1'
    })
    expect(placementOf(mergeAppState(older, newer), 'plant')).toMatchObject({ gridX: 7, gridY: 7 })
    expect(placementOf(mergeAppState(newer, older), 'plant')).toMatchObject({ gridX: 7, gridY: 7 })
  })

  it('旧档落位没有时间戳：相互冲突时保持本地优先；遇到墓碑时墓碑胜', () => {
    // 无时间戳 vs 无时间戳 → 本地优先（既有行为）
    const local = createMockState({
      showcaseSandboxes: [sb('sandbox-1', [{ blueprintId: 'plant', gridX: 1, gridY: 1 }])],
      activeSandboxId: 'sandbox-1'
    })
    const remote = createMockState({
      showcaseSandboxes: [sb('sandbox-1', [{ blueprintId: 'plant', gridX: 9, gridY: 9 }])],
      activeSandboxId: 'sandbox-1'
    })
    expect(placementOf(mergeAppState(local, remote), 'plant')).toMatchObject({ gridX: 1, gridY: 1 })
    // 无时间戳 vs 有时间戳 → 有时间戳的更新
    const dated = createMockState({
      showcaseSandboxes: [
        sb('sandbox-1', [
          { blueprintId: 'plant', gridX: 8, gridY: 8, placedAt: '2026-12-01T10:00:00.000Z' }
        ])
      ],
      activeSandboxId: 'sandbox-1'
    })
    expect(placementOf(mergeAppState(local, dated), 'plant')).toMatchObject({ gridX: 8, gridY: 8 })
    // 旧客户端写入的落位（无时间戳）遇到墓碑 → 视为最早，墓碑胜
    const tombstoned = createMockState({
      showcaseSandboxes: [sb('sandbox-1')],
      activeSandboxId: 'sandbox-1',
      showcaseTombstones: { plant: '2026-12-02T10:00:00.000Z' }
    })
    expect(sandboxOf(mergeAppState(local, tombstoned), 'plant')).toBeNull()
  })

  it('两侧都有同一座建筑的撤下墓碑时保留更晚的那个', () => {
    const earlier = createMockState({
      showcaseSandboxes: [sb('sandbox-1')],
      activeSandboxId: 'sandbox-1',
      showcaseTombstones: { plant: '2026-12-01T10:00:00.000Z' }
    })
    const later = createMockState({
      showcaseSandboxes: [sb('sandbox-1')],
      activeSandboxId: 'sandbox-1',
      showcaseTombstones: { plant: '2026-12-05T10:00:00.000Z' }
    })
    // 无论谁是本地，都保留更晚的撤下时间
    expect(mergeAppState(earlier, later).showcaseTombstones?.plant).toBe('2026-12-05T10:00:00.000Z')
    expect(mergeAppState(later, earlier).showcaseTombstones?.plant).toBe('2026-12-05T10:00:00.000Z')
  })

  it('两侧的沙盘互相被对方的删除墓碑清空时，回落到一个未被删除的默认沙盘而不是崩掉', () => {
    const local = createMockState({
      showcaseSandboxes: [sb('sandbox-1', [{ blueprintId: 'plant', gridX: 1, gridY: 1 }])],
      activeSandboxId: 'sandbox-1',
      deletedSandboxes: [{ id: 'sandbox-2', deletedAt: '2026-12-02T10:00:00.000Z' }]
    })
    const remote = createMockState({
      showcaseSandboxes: [sb('sandbox-2', [{ blueprintId: 'coffee', gridX: 1, gridY: 1 }])],
      activeSandboxId: 'sandbox-2',
      deletedSandboxes: [{ id: 'sandbox-1', deletedAt: '2026-12-03T10:00:00.000Z' }]
    })
    const merged = mergeAppState(local, remote)
    expect(merged.showcaseSandboxes?.map((s) => s.id)).toEqual(['sandbox-3'])
    expect(merged.activeSandboxId).toBe('sandbox-3')
    expect(merged.showcaseSandboxes?.[0].placements).toEqual([])
    expect(merged.deletedSandboxes).toHaveLength(2)
  })

  it('没有墓碑、没有时间戳时合并结果与旧实现完全一致（不凭空多出字段）', () => {
    const merged = mergeAppState(createMockState({}), createMockState({}))
    expect('showcaseTombstones' in merged).toBe(false)
    expect('deletedSandboxes' in merged).toBe(false)
  })
})

/** 铭言与提醒记录的删除收敛：清空铭言、删除习惯之后，不被没同步过的旧设备撤销 */
describe('铭言与提醒记录的删除收敛', () => {
  const habit = (id: string): Habit => ({
    id,
    name: id,
    frequency: { type: 'daily' },
    createdAt: '2026-01-01T00:00:00.000Z'
  })

  it('A 清空铭言后，与仍留着旧文字的 B 合并（两个方向）都保持清空', () => {
    const cleared = createMockState({
      foundationNotes: { plant: '' },
      foundationNoteUpdatedAt: { plant: '2026-12-05T10:00:00.000Z' }
    })
    const stale = createMockState({ foundationNotes: { plant: '旧文字' } })
    expect(mergeAppState(cleared, stale).foundationNotes?.plant).toBe('')
    expect(mergeAppState(stale, cleared).foundationNotes?.plant).toBe('')
  })

  it('清空之后再写的新铭言（时间更晚）不会被旧设备上的清空抹掉', () => {
    const rewritten = createMockState({
      foundationNotes: { plant: '新文字' },
      foundationNoteUpdatedAt: { plant: '2026-12-06T10:00:00.000Z' }
    })
    const clearedEarlier = createMockState({
      foundationNotes: { plant: '' },
      foundationNoteUpdatedAt: { plant: '2026-12-05T10:00:00.000Z' }
    })
    expect(mergeAppState(rewritten, clearedEarlier).foundationNotes?.plant).toBe('新文字')
    expect(mergeAppState(clearedEarlier, rewritten).foundationNotes?.plant).toBe('新文字')
  })

  it('两侧都没有时间戳的旧档保持本地优先（既有行为不变）；时间戳表随合并保留较晚者', () => {
    const local = createMockState({ foundationNotes: { plant: '' } })
    const remote = createMockState({ foundationNotes: { plant: '远端文字' } })
    expect(mergeAppState(local, remote).foundationNotes?.plant).toBe('')

    const a = createMockState({
      foundationNotes: { plant: 'a', coffee: 'a' },
      foundationNoteUpdatedAt: {
        plant: '2026-12-01T10:00:00.000Z',
        coffee: '2026-12-06T10:00:00.000Z'
      }
    })
    const b = createMockState({
      foundationNotes: { plant: 'b', coffee: 'b' },
      foundationNoteUpdatedAt: {
        plant: '2026-12-05T10:00:00.000Z',
        coffee: '2026-12-02T10:00:00.000Z'
      }
    })
    const merged = mergeAppState(a, b)
    expect(merged.foundationNotes).toEqual({ plant: 'b', coffee: 'a' })
    expect(merged.foundationNoteUpdatedAt).toEqual({
      plant: '2026-12-05T10:00:00.000Z',
      coffee: '2026-12-06T10:00:00.000Z'
    })
  })

  it('没有铭言时间戳时不凭空多出字段', () => {
    expect(
      'foundationNoteUpdatedAt' in mergeAppState(createMockState({}), createMockState({}))
    ).toBe(false)
  })

  it('已删除习惯的提醒记录不会随合并复活；不存在的习惯的记录一并清掉', () => {
    const local = createMockState({
      habits: [habit('h1')],
      deletedHabits: [{ id: 'h2', deletedAt: recentIso(1) }],
      reminderLog: { h1: { date: '2026-12-05', action: 'skipped' } }
    })
    const remote = createMockState({
      habits: [habit('h2')], // 旧设备上这个习惯还在
      reminderLog: {
        h1: { date: '2026-12-04', action: 'skipped' },
        h2: { date: '2026-12-06', action: 'skipped' },
        hGhost: { date: '2026-12-06', action: 'skipped' }
      }
    })
    expect(mergeAppState(local, remote).reminderLog).toEqual({
      h1: { date: '2026-12-05', action: 'skipped' }
    })
  })
})
