import { emptyArchive } from '../testSupport/fixtures'
import { describe, expect, it } from 'vitest'
import { serializeState } from './serializeState'
import type { AppState } from '../types'

function baseState(): AppState {
  return emptyArchive({
    deletedDayClaims: [{ date: '2026-11-01', deletedAt: '2026-11-02T00:00:00.000Z' }],
    deletedHabits: [{ id: 'h-deleted', deletedAt: '2026-11-03T00:00:00.000Z' }],
    repairBricks: 3,
    repairBrickMonth: '2026-11',
    showcasePlacements: [{ blueprintId: 'plant', gridX: 1, gridY: 1 }],
    foundationNotes: { plant: 'hello' },
    reminderLog: { h1: { date: '2026-11-10', action: 'skipped' } }
  })
}

describe('serializeState', () => {
  it('keeps every persisted field, including repairBrickMonth', () => {
    const out = serializeState(baseState())
    expect(out.repairBrickMonth).toBe('2026-11')
    expect(out.repairBricks).toBe(3)
    expect(out.deletedDayClaims).toHaveLength(1)
    expect(out.deletedHabits).toEqual([{ id: 'h-deleted', deletedAt: '2026-11-03T00:00:00.000Z' }])
    expect(out.foundationNotes).toEqual({ plant: 'hello' })
    expect(out.reminderLog).toEqual({ h1: { date: '2026-11-10', action: 'skipped' } })
  })

  it('does not leak runtime-only fields', () => {
    const state = baseState() as AppState & { hydrated?: boolean; saveError?: string }
    state.hydrated = true
    state.saveError = 'boom'
    const out = serializeState(state) as unknown as Record<string, unknown>
    expect('hydrated' in out).toBe(false)
    expect('saveError' in out).toBe(false)
  })
})

describe('serializeState：展台墓碑与落位时间戳', () => {
  it('撤下墓碑、沙盘墓碑、落位时间戳都随存档保留（漏一个 = 同步时删除会复活）', () => {
    const state = baseState()
    state.showcaseSandboxes = [
      {
        id: 'sandbox-1',
        placements: [
          { blueprintId: 'plant', gridX: 1, gridY: 1, placedAt: '2026-12-01T10:00:00.000Z' }
        ]
      }
    ]
    state.activeSandboxId = 'sandbox-1'
    state.showcaseTombstones = { coffee: '2026-12-02T10:00:00.000Z' }
    state.deletedSandboxes = [{ id: 'sandbox-9', deletedAt: '2026-12-02T10:00:00.000Z' }]
    const out = serializeState(state)
    expect(out.showcaseTombstones).toEqual({ coffee: '2026-12-02T10:00:00.000Z' })
    expect(out.deletedSandboxes).toEqual([
      { id: 'sandbox-9', deletedAt: '2026-12-02T10:00:00.000Z' }
    ])
    expect(out.showcasePlacements?.[0].placedAt).toBe('2026-12-01T10:00:00.000Z')
  })
})

describe('serializeState：铭言写入时间戳', () => {
  it('铭言的写入时间随存档保留（漏了 = 清空铭言在同步时会被旧设备撤销）', () => {
    const state = baseState()
    state.foundationNoteUpdatedAt = { plant: '2026-12-05T10:00:00.000Z' }
    expect(serializeState(state).foundationNoteUpdatedAt).toEqual({
      plant: '2026-12-05T10:00:00.000Z'
    })
  })
})
