import { emptyArchive } from '../testSupport/fixtures'
import { CONTENT_VERSION } from '../logic/blueprints/manifest'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import {
  createLocalStorageAdapter,
  validateState,
  sanitizeState,
  loadAndMigrate,
  normalizeState,
  prepareImport,
  STATE_KEY,
  CORRUPT_BACKUP_KEY,
  SCHEMA_VERSION
} from './adapter'
import type { AppState } from '../types'

function emptyState(): AppState {
  return emptyArchive({ activeBlueprintId: 'castle' })
}

function validState(): AppState {
  const s = emptyState()
  s.habits.push({
    id: 'h1',
    name: '读书',
    frequency: { type: 'daily' },
    createdAt: '2026-08-22T10:00:00.000Z'
  })
  s.checkIns.push({ id: 'c1', habitId: 'h1', date: '2026-08-22', at: '2026-08-22T10:30:00.000Z' })
  s.builds.push({
    id: 'b1',
    blueprintId: 'castle',
    index: 0,
    placedAt: '2026-08-22T10:30:00.000Z',
    fromHabitId: 'h1',
    bonus: false
  })
  return s
}

describe('localStorage adapter', () => {
  beforeEach(() => localStorage.clear())

  it('returns null when nothing stored', async () => {
    const a = createLocalStorageAdapter()
    expect((await a.load()).state).toBeNull()
  })

  it.each(['{ damaged JSON', 'null'])(
    'holds writes if the damaged archive cannot be backed up (%s)',
    async (raw) => {
      localStorage.setItem(STATE_KEY, raw)
      const failBackup = vi.spyOn(Storage.prototype, 'setItem').mockImplementationOnce(() => {
        throw new Error('storage quota')
      })
      try {
        const loaded = await createLocalStorageAdapter().load()
        expect(loaded).toMatchObject({ state: null, loadFailed: true })
        expect(loaded.corruptRecovered).toBeUndefined()
        expect(localStorage.getItem(STATE_KEY)).toBe(raw)
      } finally {
        failBackup.mockRestore()
      }
    }
  )

  it('roundtrips state', async () => {
    const a = createLocalStorageAdapter()
    await a.save(validState())
    const loaded = (await a.load()).state
    expect(loaded).not.toBeNull()
    expect(loaded!.habits[0].name).toBe('读书')
    expect(loaded!.activeBlueprintId).toBe('castle')
  })

  it('加载内容版本 v4 的旧存档时升级内容版本，保留原有数据和设置', async () => {
    const legacy: AppState = {
      ...validState(),
      contentVersion: 4,
      settings: { theme: 'dark', language: 'en', soundMuted: true },
      dayClaims: [
        {
          date: '2026-08-22',
          claimedAt: '2026-08-22T21:00:00.000Z',
          blockId: 'b2',
          blueprintId: 'castle'
        }
      ],
      deletedDayClaims: [{ date: '2026-08-21', deletedAt: '2026-08-21T21:00:00.000Z' }],
      repairBricks: 2,
      showcasePlacements: [{ blueprintId: 'castle', gridX: 1, gridY: 2 }],
      foundationNotes: { castle: 'Keep going' },
      reminderLog: { h1: { date: '2026-08-22', action: 'skipped' } }
    }
    localStorage.setItem(STATE_KEY, JSON.stringify(legacy))

    const loaded = (await createLocalStorageAdapter().load()).state
    expect(loaded).not.toBeNull()
    expect(loaded!.schemaVersion).toBe(legacy.schemaVersion)
    expect(loaded!.contentVersion).toBe(CONTENT_VERSION)
    expect(loaded!.habits).toEqual(legacy.habits)
    expect(loaded!.checkIns).toEqual(legacy.checkIns)
    expect(loaded!.builds).toEqual(legacy.builds)
    expect(loaded!.dayClaims).toEqual(legacy.dayClaims)
    expect(loaded!.deletedDayClaims).toEqual(legacy.deletedDayClaims)
    expect(loaded!.repairBricks).toBe(2)
    expect(loaded!.showcasePlacements).toEqual(legacy.showcasePlacements)
    expect(loaded!.foundationNotes).toEqual(legacy.foundationNotes)
    expect(loaded!.reminderLog).toEqual(legacy.reminderLog)
    expect(loaded!.settings.theme).toBe('dark')
    expect('petSkin' in loaded!.settings).toBe(false)
  })

  it('旧 enableEcoProps=false 迁移为首个沙盘素盘（D-20261127-127）', async () => {
    const legacy = {
      ...validState(),
      settings: { theme: 'light', language: 'zh', enableEcoProps: false },
      showcasePlacements: [{ blueprintId: 'castle', gridX: 1, gridY: 2 }]
    }
    localStorage.setItem(STATE_KEY, JSON.stringify(legacy))
    const loaded = (await createLocalStorageAdapter().load()).state
    expect(loaded).not.toBeNull()
    expect(loaded!.activeSandboxId).toBe('sandbox-1')
    expect(loaded!.showcaseSandboxes?.length).toBe(1)
    expect(loaded!.showcaseSandboxes?.[0].design).toBe('bare')
    expect(loaded!.showcaseSandboxes?.[0].placements).toEqual([
      { blueprintId: 'castle', gridX: 1, gridY: 2 }
    ])
    expect(loaded!.showcasePlacements).toEqual([{ blueprintId: 'castle', gridX: 1, gridY: 2 }])
  })

  it('沙盘落位清洗：未知蓝图、越界、重复与非法旋转逐条丢弃', async () => {
    const raw = {
      ...validState(),
      showcasePlacements: [],
      activeSandboxId: 'sandbox-2',
      showcaseSandboxes: [
        {
          id: 'sandbox-1',
          design: 'bloom',
          placements: [
            { blueprintId: 'castle', gridX: 1, gridY: 2, rotation: 5 },
            { blueprintId: 'castle', gridX: 3, gridY: 3 },
            { blueprintId: 'ghost', gridX: 0, gridY: 0 },
            { blueprintId: 'plant', gridX: 99, gridY: 0 }
          ]
        },
        { id: 'sandbox-2', design: 'unknown', placements: [] }
      ]
    }
    localStorage.setItem(STATE_KEY, JSON.stringify(raw))
    const loaded = (await createLocalStorageAdapter().load()).state
    expect(loaded!.activeSandboxId).toBe('sandbox-2')
    expect(loaded!.showcaseSandboxes?.[0].design).toBe('bloom')
    expect(loaded!.showcaseSandboxes?.[0].placements).toEqual([
      { blueprintId: 'castle', gridX: 1, gridY: 2, rotation: 1 }
    ])
    expect(loaded!.showcaseSandboxes?.[1].design).toBe('moss')
    expect(loaded!.showcasePlacements).toEqual([])
  })

  it('returns null on corrupt json and backs up raw content', async () => {
    localStorage.setItem(STATE_KEY, '{oops')
    const a = createLocalStorageAdapter()
    expect((await a.load()).state).toBeNull()
    const backup = localStorage.getItem(CORRUPT_BACKUP_KEY)
    expect(backup).not.toBeNull()
    expect(JSON.parse(backup!).raw).toBe('{oops')
  })

  it('returns null on wrong schemaVersion without marking corrupt', async () => {
    const s = { ...emptyState(), schemaVersion: 99 } as unknown as AppState
    localStorage.setItem(STATE_KEY, JSON.stringify(s))
    const a = createLocalStorageAdapter()
    const res = await a.load()
    expect(res.state).toBeNull()
    expect(res.needsUpgrade).toBe(true)
    // 来自未来版本的合法存档：不是损坏，不应写损坏备份
    expect(localStorage.getItem(CORRUPT_BACKUP_KEY)).toBeNull()
  })

  it('save rejects on quota errors (no silent swallowing)', async () => {
    const a = createLocalStorageAdapter()
    const failing = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('quota', 'QuotaExceededError')
    })
    await expect(a.save(emptyState())).rejects.toThrow()
    failing.mockRestore()
  })

  it('backup stores latest state under BACKUP key', async () => {
    const a = createLocalStorageAdapter()
    await a.backup!(validState())
    expect(localStorage.getItem('blockhabit-backup-latest')).not.toBeNull()
  })
})

describe('validateState (strict, for import/sync)', () => {
  it('accepts a fully valid state', () => {
    const r = validateState(validState())
    expect(r.ok).toBe(true)
  })

  it('rejects non-object / missing top-level fields', () => {
    expect(validateState(null).ok).toBe(false)
    expect(validateState('x').ok).toBe(false)
    expect(validateState({ ...emptyState(), habits: 'nope' }).ok).toBe(false)
    expect(validateState({ ...emptyState(), activeBlueprintId: '' }).ok).toBe(false)
    expect(validateState({ ...emptyState(), settings: null }).ok).toBe(false)
  })

  it('rejects habit with malformed frequency', () => {
    const s = validState()
    ;(s.habits[0] as unknown as { frequency: unknown }).frequency = 'daily'
    expect(validateState(s).ok).toBe(false)
  })

  it('rejects habit with weekly times <= 0 / custom days out of range', () => {
    const bad1 = validState()
    bad1.habits[0] = { ...bad1.habits[0], frequency: { type: 'weekly', times: 0 } }
    expect(validateState(bad1).ok).toBe(false)
    const bad2 = validState()
    bad2.habits[0] = { ...bad2.habits[0], frequency: { type: 'custom', days: [0, 9] } }
    expect(validateState(bad2).ok).toBe(false)
  })

  it('rejects checkIns containing null or bad date', () => {
    const s1 = validState()
    ;(s1.checkIns as unknown[])[0] = null
    expect(validateState(s1).ok).toBe(false)
    const s2 = validState()
    s2.checkIns[0] = { ...s2.checkIns[0], date: '2026/08/22' }
    expect(validateState(s2).ok).toBe(false)
  })

  it('rejects builds missing blueprintId or negative index', () => {
    const s1 = validState()
    delete (s1.builds[0] as unknown as Record<string, unknown>).blueprintId
    expect(validateState(s1).ok).toBe(false)
    const s2 = validState()
    s2.builds[0] = { ...s2.builds[0], index: -1 }
    expect(validateState(s2).ok).toBe(false)
  })

  it('rejects future schema versions', () => {
    const s = { ...validState(), schemaVersion: SCHEMA_VERSION + 1 }
    expect(validateState(s).ok).toBe(false)
  })
})

describe('sanitizeState (lenient, for local load)', () => {
  it('drops invalid elements and keeps valid ones', () => {
    const s = validState()
    ;(s.checkIns as unknown[]).push(null)
    s.builds.push({ id: 'bad' } as unknown as AppState['builds'][number])
    const cleaned = sanitizeState(s)
    expect(cleaned).not.toBeNull()
    expect(cleaned!.habits).toHaveLength(1)
    expect(cleaned!.checkIns).toHaveLength(1)
    expect(cleaned!.builds).toHaveLength(1)
  })

  it('returns null when top-level structure is broken', () => {
    expect(sanitizeState(null)).toBeNull()
    expect(sanitizeState({ ...emptyState(), settings: 'x' })).toBeNull()
  })

  it('normalizes custom days to valid weekdays (strict path rejects them, lenient must repair)', () => {
    // 严格校验（导入/同步）会整体拒绝越界星期；宽松读档只兜底了「空 days」，
    // [0, 8, 9] 这种却能进内存 —— 而 currentStreak 遇到「没有合法星期」会无限回溯。
    const withDays = (days: unknown): AppState => ({
      ...validState(),
      habits: [{ ...validState().habits[0], frequency: { type: 'custom', days } as never }]
    })
    // 全部非法 → 与空 days 同口径，回落到工作日
    expect(sanitizeState(withDays([0, 8, 9]))!.habits[0].frequency).toEqual({
      type: 'custom',
      days: [1, 2, 3, 4, 5]
    })
    // 混入非法值 → 只保留合法星期，习惯本身保留
    const mixed = sanitizeState(withDays([3, 0, 1, 7.5, '2']))!.habits[0].frequency
    expect(mixed.type).toBe('custom')
    expect(mixed.type === 'custom' && mixed.days).toEqual([3, 1])
    // 非数组（损坏档）→ 同样回落，不抛错
    expect(sanitizeState(withDays('everyday'))!.habits[0].frequency).toEqual({
      type: 'custom',
      days: [1, 2, 3, 4, 5]
    })
    // weekly times 坏了同理：修复为每周 1 次，而不是把整个习惯丢掉（历史还在）
    const badWeekly = sanitizeState({
      ...validState(),
      habits: [{ ...validState().habits[0], frequency: { type: 'weekly', times: 0 } as never }]
    })!
    expect(badWeekly.habits[0].frequency).toEqual({ type: 'weekly', times: 1 })
    // 排期类型本身不认识（缺 frequency / 未知类型）→ 仍然丢弃，这属于记录损坏而非字段损坏
    expect(
      sanitizeState({
        ...validState(),
        habits: [{ ...validState().habits[0], frequency: 'daily' } as never]
      })!.habits
    ).toHaveLength(0)
  })

  it('coerces invalid settings fields via normalizeState (theme fallback)', () => {
    const s = validState()
    ;(s.settings as unknown as Record<string, unknown>).theme = 'neon'
    const cleaned = sanitizeState(s)
    expect(cleaned).not.toBeNull()
    expect(cleaned!.settings.theme).toBe('light')
  })
})

describe('退役的 v1 存档', () => {
  it('浏览器启动遇到退役的 v1 档时挂起持久化并保护原件', async () => {
    const raw = JSON.stringify({ ...validState(), schemaVersion: 1 })
    localStorage.setItem(STATE_KEY, raw)
    try {
      const result = await createLocalStorageAdapter().load()
      expect(result).toMatchObject({ state: null, loadFailed: true })
      expect(localStorage.getItem(STATE_KEY)).toBe(raw)
    } finally {
      localStorage.removeItem(STATE_KEY)
    }
  })

  it('严格校验与清洗都拒绝 v1 档', () => {
    const old = { ...validState(), schemaVersion: 1 }
    expect(validateState(old)).toEqual({ ok: false, error: 'schema-version' })
    expect(sanitizeState(old)).toBeNull()
  })
})

describe('loadAndMigrate (current version)', () => {
  it('migrates current-version state through validate+normalize', () => {
    const r = loadAndMigrate(validState())
    expect('state' in r).toBe(true)
    if (!('state' in r) || r.state === null) throw new Error('expected migrated state')
    // normalizeState 补齐所有设置字段
    expect(r.state.settings.enableAmbientLighting).toBe(true)
    expect(r.state.settings.soundMuted).toBe(false)
  })

  it('flags needsUpgrade for future versions', () => {
    const s = { ...validState(), schemaVersion: SCHEMA_VERSION + 3 }
    const r = loadAndMigrate(s)
    expect(r.state).toBeNull()
    expect('needsUpgrade' in r && r.needsUpgrade).toBe(true)
  })
})

describe('展台墓碑与落位时间戳的校验与清洗', () => {
  it('validateState：两类墓碑是可选字段，出现时必须合法', () => {
    const withTomb = (showcaseTombstones: unknown) => ({ ...validState(), showcaseTombstones })
    expect(validateState(withTomb({ plant: '2026-12-02T10:00:00.000Z' })).ok).toBe(true)
    expect(
      validateState({
        ...validState(),
        deletedSandboxes: [{ id: 'sandbox-2', deletedAt: '2026-12-02T10:00:00.000Z' }]
      }).ok
    ).toBe(true)
    expect(validateState(withTomb({ ghost: '2026-12-02T10:00:00.000Z' })).ok).toBe(false)
    expect(validateState(withTomb({ plant: 'not-a-date' })).ok).toBe(false)
    expect(validateState(withTomb('x')).ok).toBe(false)
    expect(
      validateState({ ...validState(), deletedSandboxes: [{ id: '', deletedAt: 'x' }] }).ok
    ).toBe(false)
  })

  it('宽松读档：合法的保留、非法的丢弃，并随存档往返', async () => {
    const a = createLocalStorageAdapter()
    const s = validState()
    s.showcaseSandboxes = [
      {
        id: 'sandbox-1',
        placements: [
          { blueprintId: 'plant', gridX: 1, gridY: 1, placedAt: '2026-12-01T10:00:00.000Z' },
          { blueprintId: 'castle', gridX: 2, gridY: 2, placedAt: 'garbage' }
        ]
      }
    ]
    s.activeSandboxId = 'sandbox-1'
    s.showcaseTombstones = {
      coffee: '2026-12-02T10:00:00.000Z',
      ghost: '2026-12-02T10:00:00.000Z',
      castle: 'nope'
    }
    s.deletedSandboxes = [
      { id: 'sandbox-9', deletedAt: '2026-12-02T10:00:00.000Z' },
      { id: 'bad', deletedAt: 'nope' }
    ]
    await a.save(s)
    const loaded = (await a.load()).state!
    expect(loaded.showcaseTombstones).toEqual({ coffee: '2026-12-02T10:00:00.000Z' })
    expect(loaded.deletedSandboxes).toEqual([
      { id: 'sandbox-9', deletedAt: '2026-12-02T10:00:00.000Z' }
    ])
    expect(loaded.showcaseSandboxes?.[0].placements).toEqual([
      { blueprintId: 'plant', gridX: 1, gridY: 1, placedAt: '2026-12-01T10:00:00.000Z' },
      { blueprintId: 'castle', gridX: 2, gridY: 2 }
    ])
  })
})

describe('铭言写入时间戳的校验与清洗', () => {
  it('validateState：可选字段，出现时键必须是已知蓝图、值必须是可解析时间', () => {
    const withAt = (foundationNoteUpdatedAt: unknown) => ({
      ...validState(),
      foundationNoteUpdatedAt
    })
    expect(validateState(withAt({ plant: '2026-12-02T10:00:00.000Z' })).ok).toBe(true)
    expect(validateState(withAt({ ghost: '2026-12-02T10:00:00.000Z' })).ok).toBe(false)
    expect(validateState(withAt({ plant: 'nope' })).ok).toBe(false)
  })

  it('宽松读档丢弃非法条目；全部非法时不保留该字段', async () => {
    const a = createLocalStorageAdapter()
    const s = validState()
    s.foundationNoteUpdatedAt = {
      plant: '2026-12-02T10:00:00.000Z',
      ghost: '2026-12-02T10:00:00.000Z',
      castle: 'nope'
    }
    await a.save(s)
    expect((await a.load()).state!.foundationNoteUpdatedAt).toEqual({
      plant: '2026-12-02T10:00:00.000Z'
    })
    const allBad = validState()
    allBad.foundationNoteUpdatedAt = { ghost: '2026-12-02T10:00:00.000Z' }
    await a.save(allBad)
    expect((await a.load()).state!.foundationNoteUpdatedAt).toBeUndefined()
  })
})

/**
 * A3 回归：存档里的蓝图外键必须校验。
 * 未知 activeBlueprintId / builds[].blueprintId 会让渲染层 getBlueprint 抛错 → 整树卸载白屏，
 * 且坏档会被立即落盘形成 crash loop。
 */
function base(over: Record<string, unknown> = {}) {
  return {
    schemaVersion: 2,
    habits: [],
    checkIns: [],
    builds: [],
    activeBlueprintId: 'plant',
    completedBlueprintIds: [],
    settings: { theme: 'light', language: 'zh' },
    ...over
  }
}

function block(over: Record<string, unknown> = {}) {
  return {
    id: 'b1',
    blueprintId: 'plant',
    index: 0,
    placedAt: new Date().toISOString(),
    fromHabitId: 'h1',
    bonus: false,
    ...over
  }
}

describe('存档蓝图外键校验', () => {
  it('validateState 接受合法外键', () => {
    const res = validateState(base({ builds: [block()] }))
    expect(res.ok).toBe(true)
  })

  it('validateState 拒绝未知 activeBlueprintId', () => {
    const res = validateState(base({ activeBlueprintId: 'ghost-castle' }))
    expect(res.ok).toBe(false)
  })

  it('validateState 拒绝 builds 里的未知 blueprintId', () => {
    const res = validateState(base({ builds: [block({ blueprintId: 'ghost-castle' })] }))
    expect(res.ok).toBe(false)
  })

  it('validateState 拒绝 completedBlueprintIds 里的未知 id', () => {
    const res = validateState(base({ completedBlueprintIds: ['plant', 'ghost-castle'] }))
    expect(res.ok).toBe(false)
  })

  it('sanitizeState 把未知 activeBlueprintId 回落到第一座蓝图（不白屏）', () => {
    const state = sanitizeState(base({ activeBlueprintId: 'ghost-castle' }))
    expect(state).not.toBeNull()
    expect(state!.activeBlueprintId).toBe('plant')
  })

  it('sanitizeState 丢弃未知蓝图的积木，保留合法积木', () => {
    const state = sanitizeState(
      base({
        builds: [block(), block({ id: 'b2', blueprintId: 'ghost-castle', index: 1 })],
        completedBlueprintIds: ['ghost-castle']
      })
    )
    expect(state).not.toBeNull()
    expect(state!.builds).toHaveLength(1)
    expect(state!.builds[0].blueprintId).toBe('plant')
    expect(state!.completedBlueprintIds).toEqual([])
  })
})

function minimal(settings: Record<string, unknown>): AppState {
  return { settings } as unknown as AppState
}

describe('normalizeState evening nudge defaults', () => {
  it('defaults to disabled at 21:00 for old saves without the fields', () => {
    const next = normalizeState(minimal({ theme: 'light', language: 'zh' }))
    expect(next.settings.eveningNudgeEnabled).toBe(false)
    expect(next.settings.eveningNudgeTime).toBe('21:00')
  })

  it('keeps a valid enabled choice', () => {
    const next = normalizeState(minimal({ eveningNudgeEnabled: true, eveningNudgeTime: '20:30' }))
    expect(next.settings.eveningNudgeEnabled).toBe(true)
    expect(next.settings.eveningNudgeTime).toBe('20:30')
  })

  it('rejects invalid time strings', () => {
    const next = normalizeState(minimal({ eveningNudgeTime: '9:5' }))
    expect(next.settings.eveningNudgeTime).toBe('21:00')
  })
})

function v1Archive() {
  return {
    schemaVersion: 1,
    habits: [
      {
        id: 'h1',
        name: '读书',
        frequency: { type: 'daily' },
        createdAt: '2026-01-01T00:00:00.000Z'
      }
    ],
    checkIns: [
      {
        id: 'c1',
        habitId: 'h1',
        date: '2026-01-02',
        at: '2026-01-02T08:00:00.000Z',
        placedBlockId: 'b1',
        rewardBlockIndex: 0
      }
    ],
    builds: [
      {
        id: 'b1',
        blueprintId: 'plant',
        index: 0,
        placedAt: '2026-01-02T08:00:00.000Z',
        fromHabitId: 'h1',
        bonus: false
      },
      // v1 的全勤块：fromHabitId 为 '__day__'
      {
        id: 'bDay',
        blueprintId: 'plant',
        index: 1,
        placedAt: '2026-01-02T12:00:00.000Z',
        fromHabitId: '__day__',
        bonus: true
      }
    ],
    activeBlueprintId: 'plant',
    completedBlueprintIds: [],
    settings: { theme: 'light', language: 'zh' },
    // v1 形态：字符串数组
    dayClaims: ['2026-01-02']
  }
}

describe('存档导入', () => {
  it.each([
    ['带全勤日期', ['2026-01-02']],
    ['无全勤记录', []]
  ])('拒绝退役的 v1 档（%s）', (_label, dayClaims) => {
    expect(prepareImport({ ...v1Archive(), dayClaims })).toBeNull()
  })

  function baseV2(): Record<string, unknown> {
    return {
      schemaVersion: 2,
      habits: [
        {
          id: 'h1',
          name: '读书',
          frequency: { type: 'daily' },
          createdAt: '2026-01-01T00:00:00.000Z'
        }
      ],
      checkIns: [],
      builds: [],
      activeBlueprintId: 'plant',
      completedBlueprintIds: [],
      settings: { theme: 'light', language: 'zh' },
      dayClaims: []
    }
  }

  it('D-20261128-135：拒绝 checkIn 可选字段类型错误', () => {
    const state = baseV2()
    state.checkIns = [
      {
        id: 'c1',
        habitId: 'h1',
        date: '2026-01-02',
        at: '2026-01-02T08:00:00.000Z',
        note: 123 as unknown as string
      }
    ]
    expect(prepareImport(state)).toBeNull()
  })

  it('D-20261128-135：拒绝 foundationNotes 非字符串值', () => {
    const state = { ...baseV2(), foundationNotes: { plant: 123 } }
    expect(prepareImport(state)).toBeNull()
  })

  it('D-20261128-135：合法 foundationNotes 保留', () => {
    const state = { ...baseV2(), foundationNotes: { plant: 'hello' } }
    expect(prepareImport(state)?.foundationNotes).toEqual({ plant: 'hello' })
  })

  it('prepareImport 拒绝损坏档', () => {
    expect(prepareImport({ schemaVersion: 2, habits: 'nope' })).toBeNull()
  })
})

it('本地快照配额不足时向导入方报告失败，主档仍能写入', async () => {
  const a = createLocalStorageAdapter()
  const fail = vi.spyOn(Storage.prototype, 'setItem').mockImplementationOnce(() => {
    throw new Error('quota')
  })
  try {
    await expect(a.backup!(validState())).rejects.toThrow('quota')
    expect(fail.mock.calls[0][0]).toBe('blockhabit-backup-latest')
    await a.save(validState())
    expect(localStorage.getItem(STATE_KEY)).toBe(JSON.stringify(validState()))
  } finally {
    fail.mockRestore()
  }
})
