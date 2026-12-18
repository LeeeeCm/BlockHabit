import { describe, it, expect } from 'vitest'
import { mergeAppState } from './merge'
import { getBlueprint } from '../logic/blueprints'
import type { AppState, CheckIn, Habit, ShowcasePlacement, ShowcaseSandbox } from '../types'
import { createMockState, recentDate, recentIso } from '../testSupport/mergeFixtures'
describe('mergeAppState facts merge (schema v2)', () => {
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
