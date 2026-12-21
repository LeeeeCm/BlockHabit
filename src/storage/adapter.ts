import { compareTimestamps } from '../logic/dates'
import { REPAIR_MAX } from '../logic/repairBricks'
import type {
  AppState,
  DayClaim,
  DeletedDayClaim,
  DeletedHabit,
  DeletedSandbox,
  ReminderLogEntry,
  ShowcasePlacement,
  ShowcaseSandbox
} from '../types'
import { blueprintOrder } from '../logic/blueprints'
import { CONTENT_VERSION, normalizeContentVersion } from '../logic/blueprints/manifest'
import {
  DEFAULT_SANDBOX_ID,
  SHOWCASE_GRID_SIZE,
  SHOWCASE_SANDBOX_MAX,
  createShowcaseSandbox,
  normalizeSandboxDesign
} from '../logic/showcase'
import { normalizePetColor } from '../pet/types'
import { isValidWeekday, repairFrequency, validInterval } from '../logic/habitFrequency'
import { normalizeAppearance } from '../platform/appearance'
import { LEGACY_PET_BLUEPRINT_IDS, migrateLegacyPetBlueprints } from './petBlueprintMigration'

export const STATE_KEY = 'blockhabit-state'
/** localStorage 路径的损坏档备份 key（Tauri 端为 .corrupt-backup 文件） */
export const CORRUPT_BACKUP_KEY = 'blockhabit-state-corrupt-backup'
export const BACKUP_KEY = 'blockhabit-backup-latest'
export const SCHEMA_VERSION = 2

/**
 * D-20261127-125：v4 的桌宠蓝图已下线，contentVersion 升到 5。
 * 旧 v4 存档允许读取（宠物外键由 normalizeState 末尾迁移），更高版本仍拒绝。
 * v4 里如果还引用了真正的未知蓝图（既不是当前 23 座，也不是旧 pet-cat/pet-bot），
 * 仍按「更高内容版本」拦截，避免在 sanitize 阶段被静默清洗后落盘。
 */
export function isFutureContentVersionState(v: Record<string, unknown>): boolean {
  const version = normalizeContentVersion(v.contentVersion)
  if (version > CONTENT_VERSION) return true
  if (version !== 4) return false
  const ids: unknown[] = [v.activeBlueprintId]
  for (const key of ['builds', 'completedBlueprintIds', 'showcasePlacements'] as const) {
    const items = v[key]
    if (!Array.isArray(items)) continue
    for (const item of items) {
      ids.push(isRecord(item) ? (item.blueprintId ?? item.id) : item)
    }
  }
  return ids.some((id) => typeof id === 'string' && !isKnownBlueprintId(id))
}

export interface LoadResult {
  state: AppState | null
  /** 存档来自更新版本的应用（合法但当前版本不可读）：应挂起持久化并提示升级 */
  needsUpgrade?: boolean
  /**
   * 读取失败（IO / 权限 / 被占用 / 迁移崩溃）：与「没有存档」严格区分。
   * 调用方必须挂起持久化，否则首次交互会用空态覆盖真实存档。
   */
  loadFailed?: boolean
  /** loadFailed 时的诊断信息（仅用于本地日志与提示，不入档） */
  detail?: string
  /**
   * 存档损坏（JSON 无法解析）且原文已备份到 .corrupt-backup。
   * 调用方照常以空态启动，但必须提示用户「原档已备份」，不能静默清空。
   */
  corruptRecovered?: boolean
}

export interface StorageAdapter {
  load(): Promise<LoadResult>
  save(state: AppState): Promise<void>
  /** 覆盖性操作（导入/同步）前自动备份当前数据；有接口时写入失败必须抛出，缺少接口时显式提示风险 */
  backup?(state: AppState): Promise<void>
}

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/
const MICRO_MOODS: ReadonlySet<string> = new Set([
  'energetic',
  'hard',
  'spark',
  'calm',
  'grateful',
  'focused',
  'tired',
  'proud'
])

/**
 * 已知蓝图 id 白名单（含已下线的旧桌宠蓝图）。
 * 存档里的 activeBlueprintId / builds[].blueprintId / completedBlueprintIds 都是外键，
 * 非法外键会让 getBlueprint 在渲染层抛错（整树卸载 → 白屏），且坏档会被立即落盘形成 crash loop。
 * D-20261127-125：旧 pet-cat / pet-bot 必须先通过白名单进入 normalizeState，
 * 才能被 migrateLegacyPetBlueprints 迁进主线建筑，而不是在清洗阶段被静默丢弃。
 */
const KNOWN_BLUEPRINT_IDS: ReadonlySet<string> = new Set([
  ...blueprintOrder,
  ...LEGACY_PET_BLUEPRINT_IDS
])

export function isKnownBlueprintId(id: unknown): id is string {
  return typeof id === 'string' && KNOWN_BLUEPRINT_IDS.has(id)
}

export function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null
}

function isParseableDate(v: unknown): boolean {
  return typeof v === 'string' && !Number.isNaN(new Date(v).getTime())
}

function isValidHabitElement(h: unknown): boolean {
  if (!isRecord(h)) return false
  if (typeof h.id !== 'string' || !h.id) return false
  if (typeof h.name !== 'string') return false
  if (!isParseableDate(h.createdAt)) return false
  const f = h.frequency
  if (!isRecord(f)) return false
  if (f.type === 'daily') return f.interval === undefined || validInterval(f.interval)
  if (f.type === 'weekly')
    return typeof f.times === 'number' && Number.isFinite(f.times) && f.times > 0
  if (f.type === 'custom') {
    return Array.isArray(f.days) && f.days.length > 0 && f.days.every(isValidWeekday)
  }
  return false
}

function isValidCheckInElement(c: unknown): boolean {
  if (!isRecord(c)) return false
  if (typeof c.id !== 'string' || !c.id) return false
  if (typeof c.habitId !== 'string' || !c.habitId) return false
  if (typeof c.date !== 'string' || !DATE_RE.test(c.date)) return false
  if (!isParseableDate(c.at)) return false
  if (c.value !== undefined && (typeof c.value !== 'number' || !Number.isFinite(c.value)))
    return false
  if (c.bonus !== undefined && typeof c.bonus !== 'boolean') return false
  if (c.streakRepair !== undefined && typeof c.streakRepair !== 'boolean') return false
  if (c.streakMilestoneAwarded !== undefined && typeof c.streakMilestoneAwarded !== 'boolean')
    return false
  if (
    c.actualMinutes !== undefined &&
    (typeof c.actualMinutes !== 'number' || !Number.isFinite(c.actualMinutes))
  )
    return false
  if (c.note !== undefined && typeof c.note !== 'string') return false
  if (c.mood !== undefined && !MICRO_MOODS.has(c.mood as string)) return false
  if (c.starred !== undefined && typeof c.starred !== 'boolean') return false
  if (c.deletedAt !== undefined && !isParseableDate(c.deletedAt)) return false
  if (c.placedBlockId !== undefined) {
    if (typeof c.placedBlockId !== 'string' || !c.placedBlockId) return false
  }
  if (c.blueprintId !== undefined) {
    if (typeof c.blueprintId !== 'string' || !isKnownBlueprintId(c.blueprintId)) return false
  }
  // D-20261126-118：自定义心境文本；长度上限与卡片胶囊一致，超长视为损坏而不是静默截断
  if (c.moodNote !== undefined) {
    if (typeof c.moodNote !== 'string') return false
    if (c.moodNote.trim().length > 12) return false
  }
  return true
}

function isValidFoundationNotes(v: unknown): boolean {
  return (
    isRecord(v) &&
    Object.entries(v).every(
      ([blueprintId, note]) => isKnownBlueprintId(blueprintId) && typeof note === 'string'
    )
  )
}

function isValidBlockElement(b: unknown): boolean {
  if (!isRecord(b)) return false
  if (typeof b.id !== 'string' || !b.id) return false
  if (typeof b.blueprintId !== 'string' || !b.blueprintId) return false
  if (typeof b.index !== 'number' || !Number.isInteger(b.index) || b.index < 0) return false
  if (!isParseableDate(b.placedAt)) return false
  if (typeof b.fromHabitId !== 'string') return false
  if (typeof b.bonus !== 'boolean') return false
  return true
}

/**
 * 宽容习惯谓词：身份字段（id / name / createdAt）与排期类型必须合法，
 * 但排期的「值」可以坏 —— custom days、weekly times 都由 repairFrequency 修复，不丢习惯。
 */
function isValidHabitElementLenient(h: unknown): boolean {
  if (!isRecord(h)) return false
  if (typeof h.id !== 'string' || !h.id) return false
  if (typeof h.name !== 'string') return false
  if (!isParseableDate(h.createdAt)) return false
  const f = h.frequency
  if (!isRecord(f)) return false
  return f.type === 'daily' || f.type === 'weekly' || f.type === 'custom'
}

function isValidDayClaimElement(c: unknown): boolean {
  return (
    isRecord(c) &&
    typeof c.date === 'string' &&
    DATE_RE.test(c.date) &&
    isParseableDate(c.claimedAt) &&
    typeof c.blockId === 'string'
  )
}

function isValidDeletedDayClaimElement(c: unknown): boolean {
  return (
    isRecord(c) &&
    typeof c.date === 'string' &&
    DATE_RE.test(c.date) &&
    isParseableDate(c.deletedAt)
  )
}

function isValidDeletedHabitElement(c: unknown): c is DeletedHabit {
  return isRecord(c) && typeof c.id === 'string' && c.id.length > 0 && isParseableDate(c.deletedAt)
}

/** 沙盘删除墓碑：id 与存档里的沙盘 id 同一口径 */
function isValidDeletedSandbox(c: unknown): c is DeletedSandbox {
  return (
    isRecord(c) &&
    typeof c.id === 'string' &&
    /^[A-Za-z0-9_-]{1,64}$/.test(c.id) &&
    isParseableDate(c.deletedAt)
  )
}

/** 「已知蓝图 → 可解析时间」的映射表（展台撤下墓碑、铭言写入时间共用） */
function isValidBlueprintTimestampMap(v: unknown): boolean {
  return (
    isRecord(v) &&
    Object.entries(v).every(
      ([id, removedAt]) => isKnownBlueprintId(id) && isParseableDate(removedAt)
    )
  )
}

/** 删除墓碑清洗（习惯 / 沙盘共用）：按 id 去重，保留最新的删除时间 */
function latestDeletedById<T extends { id: string; deletedAt: string }>(
  raw: unknown,
  isValid: (item: unknown) => item is T
): T[] {
  if (!Array.isArray(raw)) return []
  const byId = new Map<string, T>()
  for (const item of raw) {
    if (!isValid(item)) continue
    const existing = byId.get(item.id)
    if (!existing || compareTimestamps(item.deletedAt, existing.deletedAt) > 0) {
      byId.set(item.id, { id: item.id, deletedAt: item.deletedAt } as T)
    }
  }
  return [...byId.values()]
}

const sanitizeDeletedHabits = (raw: unknown): DeletedHabit[] =>
  latestDeletedById(raw, isValidDeletedHabitElement)

/** 沙盘墓碑清洗：没有合法条目时返回 undefined（不凭空多出字段） */
function sanitizeDeletedSandboxes(raw: unknown): DeletedSandbox[] | undefined {
  const list = latestDeletedById(raw, isValidDeletedSandbox)
  return list.length > 0 ? list : undefined
}

/** 展台撤下墓碑清洗：未知蓝图 / 非法时间的条目丢弃 */
function sanitizeBlueprintTimestampMap(raw: unknown): Record<string, string> | undefined {
  if (!isRecord(raw)) return undefined
  const out: Record<string, string> = {}
  for (const [id, at] of Object.entries(raw)) {
    if (isKnownBlueprintId(id) && isParseableDate(at)) out[id] = at as string
  }
  return Object.keys(out).length > 0 ? out : undefined
}

export type ValidateResult = { ok: true; state: AppState } | { ok: false; error: string }

/**
 * 严格校验（导入 / 远程同步用）：任一元素非法即整体拒绝。
 * 只接受当前 schema，蓝图内容版本另行检查。
 */
export function validateState(v: unknown): ValidateResult {
  if (!isRecord(v)) return { ok: false, error: 'not-an-object' }
  if (v.schemaVersion !== SCHEMA_VERSION) return { ok: false, error: 'schema-version' }
  if (isFutureContentVersionState(v)) return { ok: false, error: 'content-version' }
  if (!Array.isArray(v.habits) || !v.habits.every(isValidHabitElement))
    return { ok: false, error: 'habits' }
  if (!Array.isArray(v.checkIns) || !v.checkIns.every(isValidCheckInElement))
    return { ok: false, error: 'checkIns' }
  if (
    !Array.isArray(v.builds) ||
    !v.builds.every(isValidBlockElement) ||
    !v.builds.every((b) => isKnownBlueprintId((b as Record<string, unknown>).blueprintId))
  ) {
    return { ok: false, error: 'builds' }
  }
  if (
    v.dayClaims !== undefined &&
    (!Array.isArray(v.dayClaims) || !v.dayClaims.every(isValidDayClaimElement))
  ) {
    return { ok: false, error: 'dayClaims' }
  }
  if (
    v.deletedDayClaims !== undefined &&
    (!Array.isArray(v.deletedDayClaims) || !v.deletedDayClaims.every(isValidDeletedDayClaimElement))
  ) {
    return { ok: false, error: 'deletedDayClaims' }
  }
  if (
    v.deletedHabits !== undefined &&
    (!Array.isArray(v.deletedHabits) || !v.deletedHabits.every(isValidDeletedHabitElement))
  ) {
    return { ok: false, error: 'deletedHabits' }
  }
  if (v.showcaseTombstones !== undefined && !isValidBlueprintTimestampMap(v.showcaseTombstones)) {
    return { ok: false, error: 'showcaseTombstones' }
  }
  if (
    v.foundationNoteUpdatedAt !== undefined &&
    !isValidBlueprintTimestampMap(v.foundationNoteUpdatedAt)
  ) {
    return { ok: false, error: 'foundationNoteUpdatedAt' }
  }
  if (
    v.deletedSandboxes !== undefined &&
    (!Array.isArray(v.deletedSandboxes) || !v.deletedSandboxes.every(isValidDeletedSandbox))
  ) {
    return { ok: false, error: 'deletedSandboxes' }
  }
  if (!isKnownBlueprintId(v.activeBlueprintId)) return { ok: false, error: 'activeBlueprintId' }
  if (
    !Array.isArray(v.completedBlueprintIds) ||
    !v.completedBlueprintIds.every(isKnownBlueprintId)
  ) {
    return { ok: false, error: 'completedBlueprintIds' }
  }
  if (!isRecord(v.settings)) return { ok: false, error: 'settings' }
  if (v.foundationNotes !== undefined && !isValidFoundationNotes(v.foundationNotes)) {
    return { ok: false, error: 'foundationNotes' }
  }
  return { ok: true, state: v as unknown as AppState }
}

/**
 * 宽松清洗（本地加载用）：丢弃非法元素、保留合法部分；顶层结构损坏返回 null。
 */
export function sanitizeState(v: unknown): AppState | null {
  if (!isRecord(v) || v.schemaVersion !== SCHEMA_VERSION) return null
  if (!isRecord(v.settings)) return null
  if (!Array.isArray(v.completedBlueprintIds)) return null
  // 外键回落：未知蓝图不让渲染层抛错（否则白屏），统一收敛到第一座蓝图
  const activeBlueprintId = isKnownBlueprintId(v.activeBlueprintId)
    ? v.activeBlueprintId
    : blueprintOrder[0]
  const completedBlueprintIds = v.completedBlueprintIds.filter(isKnownBlueprintId)
  // 排期修复（空 / 越界的 custom days、非法 weekly times）在这里兜底，与 merge 侧同一套规则
  const habits = Array.isArray(v.habits)
    ? v.habits.filter(isValidHabitElementLenient).map((h) => ({
        ...(h as Record<string, unknown>),
        frequency: repairFrequency((h as Record<string, unknown>).frequency)
      }))
    : []
  const checkIns = Array.isArray(v.checkIns) ? v.checkIns.filter(isValidCheckInElement) : []
  const builds = Array.isArray(v.builds)
    ? v.builds
        .filter(isValidBlockElement)
        .filter((b) => isKnownBlueprintId((b as Record<string, unknown>).blueprintId))
    : []
  return normalizeState({
    ...(v as object),
    habits,
    checkIns,
    builds,
    activeBlueprintId,
    completedBlueprintIds
  } as AppState)
}

/** 本地读取：只清洗受支持的 schema，normalizeState 仍迁移旧蓝图内容。 */
export function loadAndMigrate(v: unknown): LoadResult {
  if (!isRecord(v)) return { state: null }
  const version = v.schemaVersion
  // v1 仅用于早期开发。挂起自动保存，保留现有原件供手动恢复。
  if (version === 1) {
    return { state: null, loadFailed: true, detail: 'Unsupported archive schema version: 1' }
  }
  if (
    isFutureContentVersionState(v) ||
    (typeof version === 'number' && Number.isInteger(version) && version > SCHEMA_VERSION)
  ) {
    return { state: null, needsUpgrade: true }
  }
  return { state: sanitizeState(v) }
}

/** 导入与远程同步先严格校验，再归一化受支持的存档。 */
export function prepareImport(v: unknown): AppState | null {
  const direct = validateState(v)
  if (direct.ok) return normalizeState(direct.state)
  return null
}

/** 清洗单个沙盘的落位：未知蓝图、越界坐标、重复蓝图与非法旋转逐条丢弃（D-20261127-127） */
function sanitizeShowcasePlacements(raw: unknown): ShowcasePlacement[] {
  if (!Array.isArray(raw)) return []
  const seen = new Set<string>()
  const out: ShowcasePlacement[] = []
  // 损坏/恶意存档可能有极长数组：只扫描前 512 条（远高于 23 座建筑的合法上限）
  for (const item of raw.slice(0, 512)) {
    if (!isRecord(item)) continue
    const blueprintId = item.blueprintId
    if (typeof blueprintId !== 'string' || !isKnownBlueprintId(blueprintId)) continue
    if (seen.has(blueprintId)) continue
    const gridX = item.gridX
    const gridY = item.gridY
    if (
      typeof gridX !== 'number' ||
      !Number.isFinite(gridX) ||
      typeof gridY !== 'number' ||
      !Number.isFinite(gridY)
    ) {
      continue
    }
    const x = Math.trunc(gridX)
    const y = Math.trunc(gridY)
    if (x < 0 || y < 0 || x >= SHOWCASE_GRID_SIZE || y >= SHOWCASE_GRID_SIZE) continue
    const rawRotation = item.rotation
    const rotation =
      typeof rawRotation === 'number' && Number.isFinite(rawRotation)
        ? ((Math.trunc(rawRotation) % 4) + 4) % 4
        : 0
    seen.add(blueprintId)
    out.push({
      blueprintId,
      gridX: x,
      gridY: y,
      ...(rotation ? { rotation } : null),
      ...(isParseableDate(item.placedAt) ? { placedAt: item.placedAt as string } : null)
    })
  }
  return out
}

/**
 * 沙盘清洗 / 旧档迁移：
 * - 有合法 sandboxes 时以它为准；同一座建筑跨沙盘重复只保留第一次出现；
 * - 只有 legacy showcasePlacements 时迁移成 sandbox-1（moss / seed 0）；
 * - activeSandboxId 失效时回落到第一个；
 * - 返回当前沙盘镜像，保证 legacy 字段始终可读。
 */
function normalizeShowcaseState(
  rawSandboxes: unknown,
  legacyPlacements: unknown,
  rawActiveId: unknown,
  legacyDesign: ShowcaseSandbox['design'] = 'moss'
): Pick<AppState, 'showcaseSandboxes' | 'activeSandboxId' | 'showcasePlacements'> {
  const sandboxes: ShowcaseSandbox[] = []
  const placedAnywhere = new Set<string>()
  const rawList = Array.isArray(rawSandboxes) ? rawSandboxes.slice(0, 32) : []
  // active 若排在 4 个上限之后，先提到队首，避免截断把当前沙盘丢掉
  if (typeof rawActiveId === 'string') {
    const activeIndex = rawList.findIndex((item) => isRecord(item) && item.id === rawActiveId)
    if (activeIndex >= SHOWCASE_SANDBOX_MAX) {
      const [activeItem] = rawList.splice(activeIndex, 1)
      rawList.unshift(activeItem)
    }
  }
  for (const item of rawList) {
    if (sandboxes.length >= SHOWCASE_SANDBOX_MAX) break
    if (!isRecord(item)) continue
    const id = item.id
    if (typeof id !== 'string' || !/^[A-Za-z0-9_-]{1,64}$/.test(id)) continue
    if (sandboxes.some((s) => s.id === id)) continue
    const placements = sanitizeShowcasePlacements(item.placements).filter((p) => {
      if (placedAnywhere.has(p.blueprintId)) return false
      placedAnywhere.add(p.blueprintId)
      return true
    })
    sandboxes.push({
      id,
      placements,
      design: normalizeSandboxDesign(item.design)
    })
  }
  if (sandboxes.length === 0) {
    const fallback = createShowcaseSandbox(
      DEFAULT_SANDBOX_ID,
      0,
      sanitizeShowcasePlacements(legacyPlacements)
    )
    sandboxes.push({ ...fallback, design: legacyDesign })
  }
  const activeSandboxId =
    typeof rawActiveId === 'string' && sandboxes.some((s) => s.id === rawActiveId)
      ? rawActiveId
      : sandboxes[0].id
  const active = sandboxes.find((s) => s.id === activeSandboxId) ?? sandboxes[0]
  // 混合写入恢复：新客户端写过 sandboxes，旧客户端随后只写了 legacy 镜像并清空 active。
  // 仅当 active 为空且镜像非空时把镜像并回 active；已在其他沙盘的建筑不重复恢复。
  if (active.placements.length === 0) {
    const legacy = sanitizeShowcasePlacements(legacyPlacements)
    if (legacy.length > 0) {
      const taken = new Set<string>()
      for (const sandbox of sandboxes) {
        if (sandbox.id === active.id) continue
        for (const p of sandbox.placements) taken.add(p.blueprintId)
      }
      const recovered = legacy.filter((p) => !taken.has(p.blueprintId))
      if (recovered.length > 0) {
        const next = sandboxes.map((s) =>
          s.id === active.id ? { ...s, placements: recovered } : s
        )
        return {
          showcaseSandboxes: next,
          activeSandboxId,
          showcasePlacements: recovered
        }
      }
    }
  }
  return {
    showcaseSandboxes: sandboxes,
    activeSandboxId,
    showcasePlacements: active.placements
  }
}

/** 旧存档缺字段时补默认值 */
export function normalizeState(s: AppState): AppState {
  const showcase = normalizeShowcaseState(
    s.showcaseSandboxes,
    s.showcasePlacements,
    s.activeSandboxId,
    // 旧全局开关 false（纯粹积木）→ 首个沙盘设计为素盘，尽量保留用户原偏好
    (s.settings as unknown as Record<string, unknown> | undefined)?.enableEcoProps === false
      ? 'bare'
      : 'moss'
  )
  const normalized: AppState = {
    ...s,
    // 旧客户端未校验可选的编辑时间。保留习惯，对缺失或损坏的版本信息走旧档路径。
    habits: s.habits?.some((h) => h.updatedAt !== undefined && !isParseableDate(h.updatedAt))
      ? s.habits.map((h) =>
          h.updatedAt === undefined || isParseableDate(h.updatedAt)
            ? h
            : { ...h, updatedAt: undefined }
        )
      : s.habits,
    // 旧客户端的同步并集可能同时带预设和自定义心境，按显示约定保留自定义值。
    checkIns: s.checkIns?.some((c) => c.mood && c.moodNote?.trim())
      ? s.checkIns.map((c) => (c.mood && c.moodNote?.trim() ? { ...c, mood: undefined } : c))
      : s.checkIns,
    // 门禁已按原始版本拦截未来内容；低于当前版本的旧档读入后即视为「本安装包可产出全部内容」，
    // 保存时统写当前版本，否则新客户端建了 v2 建筑却保留 contentVersion=1，旧客户端会误判可读并清洗数据。
    contentVersion: CONTENT_VERSION,
    settings: {
      ...normalizeAppearance(s.settings?.theme, s.settings?.language),
      enableAmbientLighting: s.settings?.enableAmbientLighting !== false,
      enableGentleDecay: s.settings?.enableGentleDecay !== false,
      soundMaterial:
        s.settings?.soundMaterial === 'walnut' ||
        s.settings?.soundMaterial === 'crystal' ||
        s.settings?.soundMaterial === 'metal' ||
        s.settings?.soundMaterial === 'mute'
          ? s.settings.soundMaterial
          : 'classic',
      enableGyroscope: Boolean(s.settings?.enableGyroscope),
      enableXRayInspection: Boolean(s.settings?.enableXRayInspection),
      soundMuted: s.settings?.soundMuted === true,
      remindersEnabled: s.settings?.remindersEnabled !== false,
      volume:
        typeof s.settings?.volume === 'number' && Number.isFinite(s.settings.volume)
          ? Math.max(0, Math.min(100, Math.round(s.settings.volume)))
          : 100,
      eveningNudgeEnabled: s.settings?.eveningNudgeEnabled === true,
      eveningNudgeTime:
        typeof s.settings?.eveningNudgeTime === 'string' &&
        /^([01]\d|2[0-3]):[0-5]\d$/.test(s.settings.eveningNudgeTime)
          ? s.settings.eveningNudgeTime
          : '21:00',
      quickCheckInEnabled: s.settings?.quickCheckInEnabled === true,
      enablePet: s.settings?.enablePet !== false,
      petSize:
        s.settings?.petSize === 'small' || s.settings?.petSize === 'large'
          ? s.settings.petSize
          : 'medium',
      petRoam: s.settings?.petRoam !== false,
      petMode:
        s.settings?.petMode === 'quiet' || s.settings?.petMode === 'lively'
          ? s.settings.petMode
          : 'companion',
      petColor: normalizePetColor(s.settings?.petColor)
    },
    dayClaims: Array.isArray(s.dayClaims)
      ? (s.dayClaims as unknown[]).flatMap((c) => {
          if (typeof c === 'string' && DATE_RE.test(c)) {
            // 防御性兼容 v1 遗留字符串
            return [
              {
                date: c,
                claimedAt: `${c}T12:00:00.000Z`,
                blockId: `migrated-${c}`,
                blueprintId: ''
              }
            ]
          }
          return isValidDayClaimElement(c) ? [c as DayClaim] : []
        })
      : [],
    deletedDayClaims: Array.isArray(s.deletedDayClaims)
      ? (s.deletedDayClaims as unknown[])
          .filter(isValidDeletedDayClaimElement)
          .map((c) => c as DeletedDayClaim)
      : [],
    deletedHabits: sanitizeDeletedHabits(s.deletedHabits),
    repairBricks:
      typeof s.repairBricks === 'number' ? Math.max(0, Math.min(REPAIR_MAX, s.repairBricks)) : 0,
    repairBrickMonth:
      typeof s.repairBrickMonth === 'string' && /^\d{4}-\d{2}$/.test(s.repairBrickMonth)
        ? s.repairBrickMonth
        : undefined,
    showcasePlacements: showcase.showcasePlacements,
    showcaseSandboxes: showcase.showcaseSandboxes,
    activeSandboxId: showcase.activeSandboxId,
    showcaseTombstones: sanitizeBlueprintTimestampMap(s.showcaseTombstones),
    deletedSandboxes: sanitizeDeletedSandboxes(s.deletedSandboxes),
    foundationNoteUpdatedAt: sanitizeBlueprintTimestampMap(s.foundationNoteUpdatedAt),
    foundationNotes: isRecord(s.foundationNotes)
      ? Object.fromEntries(
          Object.entries(s.foundationNotes).filter(
            (entry): entry is [string, string] =>
              isKnownBlueprintId(entry[0]) && typeof entry[1] === 'string'
          )
        )
      : {},
    reminderLog:
      typeof s.reminderLog === 'object' && s.reminderLog !== null
        ? Object.fromEntries(
            Object.entries(s.reminderLog as Record<string, unknown>).filter(
              (entry): entry is [string, ReminderLogEntry] =>
                isRecord(entry[1]) &&
                typeof entry[1].date === 'string' &&
                DATE_RE.test(entry[1].date) &&
                entry[1].action === 'skipped'
            )
          )
        : {}
  }
  // D-20261127-125：旧桌宠蓝图已下线，把宠物积木与事实迁进当前未完成建筑。
  return migrateLegacyPetBlueprints(normalized)
}

function backupCorruptRaw(raw: string): LoadResult {
  try {
    localStorage.setItem(CORRUPT_BACKUP_KEY, JSON.stringify({ raw, at: new Date().toISOString() }))
    return { state: null, corruptRecovered: true }
  } catch (error) {
    return { state: null, loadFailed: true, detail: String(error) }
  }
}

export function createLocalStorageAdapter(): StorageAdapter {
  return {
    async load(): Promise<LoadResult> {
      let raw: string | null
      try {
        raw = localStorage.getItem(STATE_KEY)
      } catch (e) {
        // 读取本身失败（隐私模式 / 配额 / 被策略禁用）：绝不能当成「没有存档」
        return { state: null, loadFailed: true, detail: String(e) }
      }
      if (!raw) return { state: null }
      let parsed: unknown
      try {
        parsed = JSON.parse(raw)
      } catch {
        return backupCorruptRaw(raw)
      }
      try {
        const migrated = loadAndMigrate(parsed)
        if (migrated.state || migrated.needsUpgrade || migrated.loadFailed) return migrated
        return backupCorruptRaw(raw)
      } catch (e) {
        // 迁移异常时尝试备份，并挂起持久化以保护原件。
        backupCorruptRaw(raw)
        return { state: null, loadFailed: true, detail: String(e) }
      }
    },
    async save(state: AppState): Promise<void> {
      // 失败直接抛出（配额超限等），由持久化层捕获后上报 UI
      localStorage.setItem(STATE_KEY, JSON.stringify(state))
    },
    async backup(state: AppState): Promise<void> {
      localStorage.setItem(BACKUP_KEY, JSON.stringify(state))
    }
  }
}
