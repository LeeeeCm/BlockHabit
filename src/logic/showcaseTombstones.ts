import { compareTimestamps } from './dates'
import type { DeletedSandbox, ShowcasePlacement } from '../types'
import { DEFAULT_SANDBOX_ID } from './showcase'

/**
 * 展台的删除墓碑（纯函数）：store 写墓碑、同步合并读墓碑，共用同一套判定。
 *
 * 背景：合并曾是「远端 ∪ 本地、本地优先」，任何删除都会被没同步过的旧设备撤销——
 * 在 A 上撤下一座建筑或删掉一个沙盘，B 合并时又把它加回来。
 * 规则：落位带时间戳，撤下时写墓碑；**晚于落位的撤下胜出**，重新上架（落位不早于墓碑）则保留。
 * 没有时间戳的落位（旧档 / 旧客户端写的）视为最早：任何墓碑都能否决它。
 */

/** 该落位是否已被更晚的撤下否决 */
export function isPlacementTombstoned(
  placement: ShowcasePlacement,
  tombstones: Readonly<Record<string, string>> | undefined
): boolean {
  const removedAt = tombstones?.[placement.blueprintId]
  if (!removedAt) return false
  return !placement.placedAt || compareTimestamps(removedAt, placement.placedAt) > 0
}

/** 记下一次撤下 */
export function tuckTombstone(
  tombstones: Readonly<Record<string, string>> | undefined,
  blueprintId: string,
  removedAt: string
): Record<string, string> {
  return { ...(tombstones ?? {}), [blueprintId]: removedAt }
}

/** 重新上架时清掉墓碑；没有可清的原样返回（避免凭空多出字段） */
export function clearTombstone(
  tombstones: Readonly<Record<string, string>> | undefined,
  blueprintId: string
): Record<string, string> | undefined {
  if (!tombstones || !(blueprintId in tombstones)) return tombstones
  const { [blueprintId]: _dropped, ...rest } = tombstones
  return Object.keys(rest).length > 0 ? rest : undefined
}

/** candidate 是否严格比 current 新：都有时间戳看先后；只有一个有则它新；都没有或相等为否 */
export function isNewerPlacement(
  candidate: ShowcasePlacement,
  current: ShowcasePlacement
): boolean {
  if (!candidate.placedAt) return false
  if (!current.placedAt) return true
  return compareTimestamps(candidate.placedAt, current.placedAt) > 0
}

/** 两个落位取新的一个；平局或都没有时间戳时取 preferred（调用方传本地，保持本地优先） */
export function pickNewerPlacement(
  preferred: ShowcasePlacement,
  other: ShowcasePlacement
): ShowcasePlacement {
  return isNewerPlacement(other, preferred) ? other : preferred
}

/**
 * 两张「键 → 时间戳」表取并集，同一键保留更晚的时间（展台撤下墓碑、铭言写入时间共用）；没有则返回 undefined
 */
export function latestTimestamps(
  local: Readonly<Record<string, string>> | undefined,
  remote: Readonly<Record<string, string>> | undefined
): Record<string, string> | undefined {
  if (!local) return remote ? { ...remote } : undefined
  if (!remote) return local
  const merged: Record<string, string> = { ...remote }
  for (const [id, removedAt] of Object.entries(local)) {
    if (!merged[id] || compareTimestamps(removedAt, merged[id]) > 0) merged[id] = removedAt
  }
  return merged
}

/** 同一 id 的删除墓碑取并集并保留更晚的时间（习惯墓碑、沙盘墓碑共用） */
export function mergeDeletedById<T extends { id: string; deletedAt: string }>(
  local: readonly T[] | undefined,
  remote: readonly T[] | undefined
): T[] {
  const byId = new Map<string, T>()
  for (const entry of [...(remote ?? []), ...(local ?? [])]) {
    const existing = byId.get(entry.id)
    if (!existing || compareTimestamps(entry.deletedAt, existing.deletedAt) > 0)
      byId.set(entry.id, entry)
  }
  return [...byId.values()]
}

/** 两侧的沙盘全被删除墓碑清空时（极端交错）用的回落沙盘：第一个未被删除的默认 id */
export function fallbackSandboxId(deleted: ReadonlySet<string>): string {
  for (let n = 1; ; n++) {
    const id = n === 1 ? DEFAULT_SANDBOX_ID : `sandbox-${n}`
    if (!deleted.has(id)) return id
  }
}

/** 记下一次沙盘删除；重复删除不重复记录 */
export function addDeletedSandbox(
  list: readonly DeletedSandbox[] | undefined,
  id: string,
  deletedAt: string
): DeletedSandbox[] {
  if (list?.some((d) => d.id === id)) return [...list]
  return [...(list ?? []), { id, deletedAt }]
}
