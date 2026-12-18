import type { AppState, DayClaim } from '../types'
export function createMockState(overrides: Partial<AppState> = {}): AppState {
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

export function claim(
  date: string,
  claimedAt: string,
  blockId: string,
  blueprintId = 'plant'
): DayClaim {
  return { date, claimedAt, blockId, blueprintId }
}

/** 近期日期（ISO 日期部分）：GC 会清理 90 天前的墓碑，测试夹具必须贴近当前时间 */
export function recentDate(daysAgo: number): string {
  const d = new Date(Date.now() - daysAgo * 86_400_000)
  const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
  return key
}

export function recentIso(daysAgo: number, hour = 8): string {
  const h = String(hour).padStart(2, '0')
  return `${recentDate(daysAgo)}T${h}:00:00.000Z`
}
