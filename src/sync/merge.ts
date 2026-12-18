import type {
  AppState,
  CheckIn,
  DayClaim,
  Habit,
  ReminderLogEntry,
  ShowcasePlacement,
  ShowcaseSandbox
} from '../types'
import { compareTimestamps } from '../logic/dates'
import { blueprints } from '../logic/blueprints'
import { CONTENT_VERSION } from '../logic/blueprints/manifest'
import { rebuildBuilds, liveCheckInsView, BLUEPRINT_CAPACITY } from '../logic/builds'
import { SHOWCASE_SANDBOX_MAX, createShowcaseSandbox } from '../logic/showcase'
import { resolveShowcaseState } from '../logic/showcaseState'
import { repairFrequency } from '../logic/habitFrequency'
import {
  fallbackSandboxId,
  isPlacementTombstoned,
  isNewerPlacement,
  mergeDeletedById,
  latestTimestamps,
  pickNewerPlacement
} from '../logic/showcaseTombstones'

/** 安全获取蓝图总块数（未知/畸形 id 返回 null，不抛异常） */
function blueprintBlockCount(id: string): number | null {
  const bp = blueprints[id]
  return bp ? bp.blocks.length : null
}

/**
 * 同步合并原则（schema v2）：
 * - 只对「事实层」合并：习惯（LWW）、打卡（id 合并 + 删除墓碑）、全勤领取（按日 LWW + 墓碑）；
 * - 积木层是事实的确定性投影：合并完成后由 rebuildBuilds 重建，index 天然压实且多端一致；
 * - 设置为全字段并集（本地优先），低冲突可接受。
 */

/** 新者胜：updatedAt 缺失的一方视为旧（兼容旧档，保持本地优先的旧行为） */
function isNewerHabit(local: Habit, remote: Habit): boolean {
  if (local.updatedAt && remote.updatedAt) {
    return compareTimestamps(local.updatedAt, remote.updatedAt) >= 0 // 同刻本地胜
  }
  if (local.updatedAt) return true
  if (remote.updatedAt) return false
  return true
}

/**
 * Merges habits by id with updatedAt LWW (newest edit wins, including archive/restore/pin).
 * Habits without updatedAt (legacy archives) fall back to local-priority spread.
 */
/**
 * 排期坏了（空 / 越界的 custom days、非法 weekly times）就地修复并保留习惯，而不是静默丢弃。
 * 规则与宽松读档共用 logic/habitFrequency，避免两处各修各的而再次漂移。
 */
function clampHabit(h: Habit): Habit {
  if (!h || !h.id) return h
  return { ...h, frequency: repairFrequency(h.frequency) as Habit['frequency'] }
}

function mergeHabits(localHabits: Habit[], remoteHabits: Habit[]): Habit[] {
  const habitMap = new Map<string, Habit>()
  for (const h of remoteHabits || []) {
    if (h && h.id) {
      // 不再用 isValidHabit 静默丢弃：坏排期（空 / 越界 days 等）统一修复，保留习惯
      habitMap.set(h.id, clampHabit(h))
    }
  }
  for (const h of localHabits || []) {
    if (!h || !h.id) continue
    const existing = habitMap.get(h.id)
    if (!existing) {
      habitMap.set(h.id, clampHabit(h))
    } else {
      habitMap.set(h.id, isNewerHabit(h, existing) ? clampHabit(h) : existing)
    }
  }
  return Array.from(habitMap.values())
}

// 仅用于同类时间平局选一种已存在的写法，不参与活记录与撤销的胜负。
function compareEventText(a: string, b: string) {
  return compareTimestamps(a, b) || (a < b ? -1 : a > b ? 1 : 0)
}

function pickReward(a: CheckIn, b: CheckIn): CheckIn {
  if (!a.placedBlockId || !a.blueprintId) return b.placedBlockId && b.blueprintId ? b : a
  if (!b.placedBlockId || !b.blueprintId) return a
  if (a.placedBlockId !== b.placedBlockId) return a.placedBlockId > b.placedBlockId ? a : b
  if (a.blueprintId !== b.blueprintId) return a.blueprintId > b.blueprintId ? a : b
  return a.bonus ? a : b
}

/**
 * Merges counter check-ins by id and other check-ins by habitId+date, with deletion tombstones:
 * the later of the live check-in's `at` and the tombstone's `deletedAt` wins, so an undo cannot
 * be resurrected by an older archive, while a deliberate re-check-in after undo survives sync.
 * Enriches surviving live check-ins by merging metadata (notes, mood, starred).
 */
function mergeCheckIns(
  localCheckIns: CheckIn[],
  remoteCheckIns: CheckIn[],
  habits: Habit[] = []
): CheckIn[] {
  const merged: CheckIn[] = []
  const idMap = new Map<string, number>()
  const dayMap = new Map<string, number>()
  const habitMap = new Map<string, Habit>(habits.map((h) => [h.id, h]))

  function addOrMerge(c: CheckIn, isRemote: boolean) {
    const habit = habitMap.get(c.habitId)
    // 数值随历史步进保存，即使习惯改型，这些独立事件仍按 ID 合并。
    const isCounter = c.value !== undefined || habit?.kind === 'counter'
    const dayKey = `${c.habitId}_${c.date}`
    let existingIndex: number | undefined

    if (c.id && idMap.has(c.id)) {
      existingIndex = idMap.get(c.id)
    } else if (!isCounter && dayMap.has(dayKey)) {
      existingIndex = dayMap.get(dayKey)
    }

    if (existingIndex !== undefined) {
      const existing = merged[existingIndex]
      const existingDeleted = Boolean(existing.deletedAt)
      const incomingDeleted = Boolean(c.deletedAt)
      let combined: CheckIn

      if (existingDeleted !== incomingDeleted) {
        // D-20261128-133：墓碑与重新打卡不能无条件让墓碑胜出。
        // 比较“最后一次事件”的时间：打卡看 at，撤销看 deletedAt；更晚发生的一方胜出。
        // 旧实现 deletedAt 任一非空即胜出，会把撤销后同日重新打卡的 live 记录吞掉。
        const existingEvent = existing.deletedAt ?? existing.at
        const incomingEvent = c.deletedAt ?? c.at
        const order = compareTimestamps(incomingEvent, existingEvent)
        const winner = order > 0 || (order === 0 && incomingDeleted) ? c : existing
        combined = { ...winner, deletedAt: winner.deletedAt }
      } else if (existingDeleted && incomingDeleted) {
        // 两边都是墓碑：保留更晚的撤销时间
        const order =
          compareEventText(c.deletedAt!, existing.deletedAt!) || compareEventText(c.at, existing.at)
        const winner = order > 0 || (order === 0 && c.id > existing.id) ? c : existing
        combined = { ...winner }
      } else {
        // 同一事实的笔记仍本地优先。不同 ID 的同日记录保留较晚的身份，
        // 否则先合并新旧打卡再收到中间撤销，可能把较晚重打的奖励一起吞掉。
        const order = compareTimestamps(c.at, existing.at)
        const chooseIncoming =
          order !== 0 ? order > 0 : c.id === existing.id ? !isRemote : c.id > existing.id
        const base = chooseIncoming ? c : existing
        const other = chooseIncoming ? existing : c
        // 奖励与发放事件绑定；不同时间的重打不能从旧事件借回块。
        const reward = order !== 0 ? base : pickReward(base, other)
        const moodNote = base.moodNote?.trim() || other.moodNote?.trim() || undefined
        combined = {
          ...other,
          ...base,
          at: order === 0 && other.at > base.at ? other.at : base.at,
          note: base.note && base.note.trim() ? base.note : other.note,
          mood: moodNote ? undefined : base.mood || other.mood,
          // D-20261126-118：自定义心境文本按「笔记」同口径合并（非空胜出）
          moodNote,
          starred: Boolean(base.starred || other.starred),
          placedBlockId: reward.placedBlockId,
          blueprintId: reward.blueprintId,
          actualMinutes: base.actualMinutes ?? other.actualMinutes,
          value: base.value ?? other.value,
          bonus: reward.bonus,
          deletedAt: undefined
        }
      }
      if (existing.id === c.id) {
        combined.streakRepair = existing.streakRepair || c.streakRepair || undefined
        combined.streakMilestoneAwarded =
          existing.streakMilestoneAwarded || c.streakMilestoneAwarded || undefined
      }
      merged[existingIndex] = combined
      if (c.id) idMap.set(c.id, existingIndex)
      if (combined.id) idMap.set(combined.id, existingIndex)
      if (existing.id) idMap.set(existing.id, existingIndex)
    } else {
      const newIdx = merged.length
      merged.push({ ...c })
      if (c.id) idMap.set(c.id, newIdx)
      if (!isCounter) dayMap.set(dayKey, newIdx)
    }
  }

  for (const c of remoteCheckIns || []) {
    addOrMerge(c, true)
  }
  for (const c of localCheckIns || []) {
    addOrMerge(c, false)
  }

  return merged.sort(
    (a, b) =>
      a.date.localeCompare(b.date) ||
      compareTimestamps(a.at, b.at) ||
      (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)
  )
}

/**
 * Merges day claims per date with timestamp LWW:
 * the later of (claimedAt, deletedAt) decides whether the day is claimed —
 * supports repeated claim / unclaim of the same day converging across devices.
 */
function mergeDayClaims(
  localClaims: DayClaim[],
  remoteClaims: DayClaim[],
  localDeleted: { date: string; deletedAt: string }[],
  remoteDeleted: { date: string; deletedAt: string }[]
): { claims: DayClaim[]; deleted: { date: string; deletedAt: string }[] } {
  const claimByDate = new Map<string, DayClaim>()
  // 同一天可能有多条导入记录。双方均走同一规则，避免把不同奖励拼在一起。
  function preferClaim(a: DayClaim, b: DayClaim): boolean {
    const order = compareTimestamps(a.claimedAt, b.claimedAt)
    if (order !== 0) return order > 0
    const complete = !!(a.blockId && a.blueprintId)
    if (complete !== !!(b.blockId && b.blueprintId)) return complete
    if (a.blockId !== b.blockId) return a.blockId > b.blockId
    if (a.blueprintId !== b.blueprintId) return (a.blueprintId ?? '') > (b.blueprintId ?? '')
    return a.claimedAt > b.claimedAt
  }
  for (const claims of [remoteClaims, localClaims]) {
    for (const c of claims || []) {
      const existing = claimByDate.get(c.date)
      if (!existing || preferClaim(c, existing)) claimByDate.set(c.date, { ...c })
    }
  }

  const deletedByDate = new Map<string, string>()
  for (const tombstones of [remoteDeleted, localDeleted]) {
    for (const d of tombstones || []) {
      const previous = deletedByDate.get(d.date)
      if (!previous || compareEventText(d.deletedAt, previous) > 0)
        deletedByDate.set(d.date, d.deletedAt)
    }
  }

  const claims: DayClaim[] = []
  for (const c of claimByDate.values()) {
    const deletedAt = deletedByDate.get(c.date)
    if (deletedAt && compareTimestamps(deletedAt, c.claimedAt) >= 0) continue // 撤销晚于领取：该日未领取
    claims.push(c)
  }
  // 已被更晚的重新领取覆盖的墓碑不再需要保留
  const deleted: { date: string; deletedAt: string }[] = []
  for (const [date, deletedAt] of deletedByDate) {
    const c = claimByDate.get(date)
    if (c && compareTimestamps(c.claimedAt, deletedAt) > 0) continue
    deleted.push({ date, deletedAt })
  }
  claims.sort((a, b) => a.date.localeCompare(b.date))
  deleted.sort((a, b) => a.date.localeCompare(b.date))
  return { claims, deleted }
}

/**
 * 铭言合并：带时间戳的写入新者胜——清空（存空串）也是一次写入，所以能跨设备收敛；
 * 两侧都没有时间戳（旧档）时保持原来的本地优先。
 */
function mergeFoundationNotes(local: AppState, remote: AppState): Record<string, string> {
  const merged: Record<string, string> = { ...(remote.foundationNotes ?? {}) }
  for (const [id, note] of Object.entries(local.foundationNotes ?? {})) {
    const remoteNote = remote.foundationNotes?.[id]
    if (remoteNote === undefined) {
      merged[id] = note
      continue
    }
    const localAt = local.foundationNoteUpdatedAt?.[id]
    const remoteAt = remote.foundationNoteUpdatedAt?.[id]
    if (localAt || remoteAt)
      merged[id] =
        remoteAt && (!localAt || compareTimestamps(remoteAt, localAt) > 0) ? remoteNote : note
    else merged[id] = note
  }
  return merged
}

/**
 * CRDT merge between local and remote AppState (schema v2).
 * Facts are merged; the block layer is rebuilt deterministically from merged facts,
 * guaranteeing identical projections (compact 0..N-1 indices) on every device.
 */
interface MergedShowcase {
  sandboxes: ShowcaseSandbox[]
  activeSandboxId: string
  placements: ShowcasePlacement[]
  tombstones: Record<string, string> | undefined
}

/**
 * 多沙盘合并（D-20261127-127）：
 * - 先按「沙盘删除墓碑」与「展台撤下墓碑」过滤两侧，再做并集 —— 否则任何删除都会被
 *   没同步过的旧设备撤销（撤下 / 移走的建筑、删掉的沙盘在两轮同步后复活）；
 * - 两侧都先解析成沙盘（只有 legacy showcasePlacements 的一侧视为 sandbox-1）；
 * - 按 id 合并：沙盘字段本地优先；同一建筑的落位时间戳新者胜（都没有时间戳时本地优先）；
 * - 顺序 = 本地沙盘在前，远端独有沙盘追加；
 * - 同一座建筑跨沙盘重复时保留时间戳最新的那次落位（平局先出现者优先），保持「只陈列在一个沙盘」；
 * - activeSandboxId 本地有效则保留，否则远端 / 第一个。
 */
function mergeShowcaseSandboxes(local: AppState, remote: AppState): MergedShowcase {
  const tombstones = latestTimestamps(local.showcaseTombstones, remote.showcaseTombstones)
  const deletedIds = new Set(
    mergeDeletedById(local.deletedSandboxes, remote.deletedSandboxes).map((d) => d.id)
  )
  /** 已删除的沙盘整个丢弃；被更晚的撤下否决的落位、未知蓝图的落位一并丢弃 */
  const prune = (sandboxes: ShowcaseSandbox[]): ShowcaseSandbox[] =>
    sandboxes
      .filter((s) => !deletedIds.has(s.id))
      .map((s) => {
        const placements = s.placements.filter(
          (p) => blueprints[p.blueprintId] && !isPlacementTombstoned(p, tombstones)
        )
        return placements.length === s.placements.length ? s : { ...s, placements }
      })
  const localShowcase = resolveShowcaseState(local)
  const remoteShowcase = resolveShowcaseState(remote)
  const localSandboxes = prune(localShowcase.sandboxes)
  const remoteSandboxes = prune(remoteShowcase.sandboxes)

  const remoteById = new Map(remoteSandboxes.map((s) => [s.id, s]))
  const merged: ShowcaseSandbox[] = []
  for (const sandbox of localSandboxes) {
    const counterpart = remoteById.get(sandbox.id)
    if (!counterpart) {
      merged.push(sandbox)
      continue
    }
    const placementMap = new Map<string, ShowcasePlacement>()
    for (const p of counterpart.placements) placementMap.set(p.blueprintId, p)
    for (const p of sandbox.placements) {
      const existing = placementMap.get(p.blueprintId)
      // 本地作首选：平局或都没有时间戳时保持本地优先
      placementMap.set(p.blueprintId, existing ? pickNewerPlacement(p, existing) : p)
    }
    merged.push({
      ...counterpart,
      ...sandbox,
      // 可选字段缺省时不能被另一侧的 undefined 覆盖
      design: sandbox.design ?? counterpart.design,
      placements: [...placementMap.values()]
    })
  }
  const localIds = new Set(localSandboxes.map((s) => s.id))
  for (const sandbox of remoteSandboxes) {
    if (!localIds.has(sandbox.id)) merged.push(sandbox)
  }

  // 跨沙盘去重：同一座建筑只陈列一次，保留时间戳最新的那次落位
  const winner = new Map<string, ShowcasePlacement>()
  for (const sandbox of merged) {
    for (const p of sandbox.placements) {
      const current = winner.get(p.blueprintId)
      if (!current || isNewerPlacement(p, current)) winner.set(p.blueprintId, p)
    }
  }
  const emitted = new Set<string>()
  const sandboxes = merged.map((sandbox) => {
    const placements = sandbox.placements.filter((p) => {
      if (winner.get(p.blueprintId) !== p || emitted.has(p.blueprintId)) return false
      emitted.add(p.blueprintId)
      return true
    })
    return placements.length === sandbox.placements.length ? sandbox : { ...sandbox, placements }
  })

  // 上限 4：确定性截断（本地顺序优先），并保证 active 沙盘在保留集合内
  const preferredActiveId =
    [localShowcase.activeId, remoteShowcase.activeId].find((id) =>
      sandboxes.some((s) => s.id === id)
    ) ?? sandboxes[0]?.id
  let capped = sandboxes
  if (capped.length > SHOWCASE_SANDBOX_MAX) {
    capped = capped.slice(0, SHOWCASE_SANDBOX_MAX)
    if (preferredActiveId && !capped.some((s) => s.id === preferredActiveId)) {
      const activeSandbox = sandboxes.find((s) => s.id === preferredActiveId)
      if (activeSandbox) capped[capped.length - 1] = activeSandbox
    }
  }
  // 两侧的沙盘全被删除墓碑清空（极端交错）：回落到一个未被删除的默认沙盘，保证至少有一个
  if (capped.length === 0) capped = [createShowcaseSandbox(fallbackSandboxId(deletedIds), 0)]
  const activeSandboxId =
    (preferredActiveId && capped.some((s) => s.id === preferredActiveId)
      ? preferredActiveId
      : capped[0]?.id) ?? capped[0].id
  const active = capped.find((s) => s.id === activeSandboxId) ?? capped[0]
  return { sandboxes: capped, activeSandboxId, placements: active.placements, tombstones }
}

export function mergeAppState(local: AppState, remote: AppState): AppState {
  const deletedHabits = mergeDeletedById(local.deletedHabits, remote.deletedHabits)
  const deletedHabitIds = new Set(deletedHabits.map((entry) => entry.id))
  const mergedHabits = mergeHabits(local.habits, remote.habits)
  // D-20261128-133：删除习惯的墓碑优先于远端旧存档；打卡按 habitId 一并过滤，
  // 避免 rebuildBuilds 把已删习惯的积木重新投影出来。
  const habits = mergedHabits.filter((habit) => !deletedHabitIds.has(habit.id))
  const checkIns = mergeCheckIns(local.checkIns, remote.checkIns, mergedHabits).filter(
    (checkIn) => !deletedHabitIds.has(checkIn.habitId)
  )
  const { claims: dayClaims, deleted: deletedDayClaims } = mergeDayClaims(
    local.dayClaims || [],
    remote.dayClaims || [],
    local.deletedDayClaims || [],
    remote.deletedDayClaims || []
  )

  // 墓碑 GC：清理超过 90 天的删除墓碑，防止存档无限膨胀
  // （已知限制：离线超过 90 天的设备参与合并时，对应删除可能复活一次）
  const gcCutoff = Date.now() - 90 * 86_400_000
  const gcCheckIns = checkIns.filter(
    (c) => !c.deletedAt || new Date(c.deletedAt).getTime() >= gcCutoff
  )
  const gcDeletedClaims = deletedDayClaims.filter(
    (d) => new Date(d.deletedAt).getTime() >= gcCutoff
  )

  // 积木层 = 事实投影（合并后重建，不再按 index 并集）
  const builds = rebuildBuilds(liveCheckInsView(gcCheckIns), dayClaims, BLUEPRINT_CAPACITY)

  const repairBricks = Math.max(local.repairBricks ?? 0, remote.repairBricks ?? 0)
  // 月份键取较晚的一个：谁的月额度结算更近，以谁为准（同月则相同）
  const repairBrickMonth = [local.repairBrickMonth, remote.repairBrickMonth]
    .filter((m): m is string => typeof m === 'string')
    .sort()
    .pop()

  const noteUpdatedAt = latestTimestamps(
    local.foundationNoteUpdatedAt,
    remote.foundationNoteUpdatedAt
  )
  const foundationNotes = mergeFoundationNotes(local, remote)

  const mergedShowcase = mergeShowcaseSandboxes(local, remote)
  const deletedSandboxes = mergeDeletedById(local.deletedSandboxes, remote.deletedSandboxes)

  // 提醒处置（跳过今天）：按 habit 保留日期更新的一方（记录本身按天覆盖，取新即最新决策）。
  // 只为合并后仍然存在的习惯保留：已删习惯的记录否则会从旧设备那边复活（本地删除时已清理过）。
  const habitIds = new Set(habits.map((h) => h.id))
  const reminderLog: Record<string, ReminderLogEntry> = {}
  const reminderLogIds = new Set([
    ...Object.keys(local.reminderLog || {}),
    ...Object.keys(remote.reminderLog || {})
  ])
  for (const id of reminderLogIds) {
    if (!habitIds.has(id)) continue
    const l = local.reminderLog?.[id]
    const r = remote.reminderLog?.[id]
    if (l && r) reminderLog[id] = l.date >= r.date ? l : r
    else if (l) reminderLog[id] = l
    else if (r) reminderLog[id] = r
  }

  // 设置全字段并集（本地优先，缺字段回退远端）
  const settings = {
    ...(remote.settings || {}),
    ...(local.settings || {})
  }

  const activeBlueprintId = local.activeBlueprintId || remote.activeBlueprintId || 'plant'

  // 完成态对账：完成列表取双方并集，但撤销可能让蓝图退回未完成——
  // 重建投影后块数不足者剔除。展台摆放随之对账：无法判定完成态的（真实数据中不存在）保守保留。
  const completedSet = new Set([
    ...(local.completedBlueprintIds || []),
    ...(remote.completedBlueprintIds || [])
  ])
  const activeCompleted = Array.from(completedSet)
    .filter((id) => {
      const total = blueprintBlockCount(id)
      return total !== null && rebuildCountForBlueprint(builds, id) >= total
    })
    .sort()
  const isIncompletePlacement = (p: ShowcasePlacement): boolean => {
    if (!completedSet.has(p.blueprintId)) return false
    const total = blueprintBlockCount(p.blueprintId)
    if (total === null) return false
    return rebuildCountForBlueprint(builds, p.blueprintId) < total
  }
  const showcaseSandboxesFiltered = mergedShowcase.sandboxes.map((sandbox) => ({
    ...sandbox,
    placements: sandbox.placements.filter((p) => !isIncompletePlacement(p))
  }))
  const activeSandboxFiltered =
    showcaseSandboxesFiltered.find((s) => s.id === mergedShowcase.activeSandboxId) ??
    showcaseSandboxesFiltered[0]

  return {
    schemaVersion: 2,
    // 内容版本取双方较高值：旧端与高内容端合并后不能把版本写低（门禁在读取前）
    // 至少为当前内容版本：合并结果可能被本安装包继续产出 v2 建筑，不能写低
    contentVersion: Math.max(
      CONTENT_VERSION,
      local.contentVersion ?? CONTENT_VERSION,
      remote.contentVersion ?? CONTENT_VERSION
    ),
    habits,
    checkIns: gcCheckIns,
    builds,
    activeBlueprintId,
    completedBlueprintIds: activeCompleted,
    settings: settings as AppState['settings'],
    dayClaims,
    deletedDayClaims: gcDeletedClaims,
    deletedHabits,
    repairBricks,
    repairBrickMonth,
    showcasePlacements: activeSandboxFiltered.placements,
    showcaseSandboxes: showcaseSandboxesFiltered,
    activeSandboxId: activeSandboxFiltered.id,
    // 墓碑随合并传播；没有墓碑时不凭空多出字段
    ...(mergedShowcase.tombstones ? { showcaseTombstones: mergedShowcase.tombstones } : {}),
    ...(deletedSandboxes.length > 0 ? { deletedSandboxes } : {}),
    ...(noteUpdatedAt ? { foundationNoteUpdatedAt: noteUpdatedAt } : {}),
    foundationNotes,
    reminderLog
  }
}

function rebuildCountForBlueprint(builds: AppState['builds'], blueprintId: string): number {
  return builds.filter((b) => b.blueprintId === blueprintId).length
}
