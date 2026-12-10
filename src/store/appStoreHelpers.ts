import type { AppState, Language, PlacedBlock, ShowcasePlacement } from '../types'
import { blueprints, getBlueprint } from '../logic/blueprints'
import { currentBuildBlueprintId, nextSlot } from '../logic/blueprint'
import { CONTENT_VERSION } from '../logic/blueprints/manifest'
import { REPAIR_MAX } from '../logic/repairBricks'
import {
  DEFAULT_SANDBOX_ID,
  createShowcaseSandbox,
  findNextAvailablePlacement
} from '../logic/showcase'
import { resolveShowcaseState, setSandboxPlacements, showcaseFields } from '../logic/showcaseState'

/**
 * appStore 的纯 helper（不依赖 store 实例）：id 生成、蓝图完成态对账、默认状态。
 */
export const uid = (): string =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`

/**
 * 给落位打上时间戳：同步合并据此判定同一建筑的新旧落位，并与撤下墓碑比较。
 * 落位 / 移动 / 旋转时调用；自动排列不调用（批量整理不应盖过别的设备上的撤下）。
 */
export function stampPlacement(
  placement: ShowcasePlacement,
  placedAt: string = new Date().toISOString()
): ShowcasePlacement {
  return { ...placement, placedAt }
}

/**
 * 对账受影响蓝图的完成状态：重建后块数不足者退回未完成。
 * 返回被移除的蓝图 id 集合，调用方据此清理所有沙盘上的落位（D-20261127-127）。
 */
export function reconcileCompletion(
  affectedBpIds: Set<string>,
  nextBuilds: PlacedBlock[],
  completedBlueprintIds: string[]
): { completed: string[]; removed: Set<string> } {
  let completed = completedBlueprintIds
  const removed = new Set<string>()
  for (const bpId of affectedBpIds) {
    if (!completed.includes(bpId)) continue
    const bp = getBlueprint(bpId)
    const count = nextBuilds.filter((b) => b.blueprintId === bpId).length
    if (count < bp.blocks.length) {
      completed = completed.filter((x) => x !== bpId)
      removed.add(bpId)
    }
  }
  return { completed, removed }
}

/** 打卡和全勤都向当前施工蓝图的下一个空槽发放积木。 */
export function getCompletionTarget(state: AppState, award = true) {
  const blueprint = getBlueprint(currentBuildBlueprintId(state.completedBlueprintIds))
  const index = state.builds.filter((block) => block.blueprintId === blueprint.id).length
  return {
    blueprintId: blueprint.id,
    totalBlocks: blueprint.blocks.length,
    index,
    slot: award ? nextSlot(blueprint.blocks, index) : null
  }
}

/** 追加积木、结算落成奖励并尝试自动上展台（D-20261130-144）。 */
export function applyCompletionBlock(
  state: AppState,
  target: ReturnType<typeof getCompletionTarget>,
  repairBricks: number,
  block: Omit<PlacedBlock, 'blueprintId' | 'index'> | undefined
) {
  const { builds, completedBlueprintIds, activeBlueprintId } = state
  const { blueprintId, index, totalBlocks } = target
  const complete =
    Boolean(block) &&
    totalBlocks > 0 &&
    index + 1 >= totalBlocks &&
    !completedBlueprintIds.includes(blueprintId)
  const completed = complete ? [...completedBlueprintIds, blueprintId] : completedBlueprintIds

  const { sandboxes, active, activeId } = resolveShowcaseState(state)
  let nextSandboxes = sandboxes
  if (complete && !active.placements.some((placement) => placement.blueprintId === blueprintId)) {
    const placement = findNextAvailablePlacement(blueprintId, active.placements, blueprints)
    // 展台已满时照常落成。
    if (placement) {
      nextSandboxes = setSandboxPlacements(sandboxes, activeId, [
        ...active.placements,
        stampPlacement(placement)
      ])
    }
  }

  const placed = block && {
    id: block.id,
    blueprintId,
    index,
    placedAt: block.placedAt,
    fromHabitId: block.fromHabitId,
    bonus: block.bonus
  }
  return {
    complete,
    fields: {
      builds: placed ? [...builds, placed] : builds,
      completedBlueprintIds: completed,
      activeBlueprintId:
        complete && activeBlueprintId === blueprintId
          ? currentBuildBlueprintId(completed)
          : activeBlueprintId,
      repairBricks: complete ? Math.min(REPAIR_MAX, repairBricks + 1) : repairBricks,
      ...showcaseFields(nextSandboxes, activeId)
    }
  }
}

export function defaultState(): AppState {
  const initialLang: Language =
    typeof navigator !== 'undefined' && navigator.language?.startsWith('zh') ? 'zh' : 'en'
  return {
    schemaVersion: 2,
    contentVersion: CONTENT_VERSION,
    habits: [],
    checkIns: [],
    builds: [],
    activeBlueprintId: 'plant',
    completedBlueprintIds: [],
    settings: {
      theme: 'light',
      language: initialLang,
      enableAmbientLighting: true,
      enableGentleDecay: true,
      soundMaterial: 'classic',
      soundMuted: false,
      remindersEnabled: true,
      volume: 100,
      eveningNudgeEnabled: false,
      eveningNudgeTime: '21:00',
      quickCheckInEnabled: false,
      enablePet: true,
      petSize: 'medium',
      petRoam: true,
      enableGyroscope: false,
      enableXRayInspection: false
    },
    dayClaims: [],
    deletedDayClaims: [],
    deletedHabits: [],
    repairBricks: 0,
    showcasePlacements: [],
    showcaseSandboxes: [createShowcaseSandbox(DEFAULT_SANDBOX_ID, 0)],
    activeSandboxId: DEFAULT_SANDBOX_ID,
    foundationNotes: {},
    reminderLog: {}
  }
}
