import { describe, it, expect } from 'vitest'
import { rebuildBuilds, BLUEPRINT_CAPACITY } from './builds'
import { blueprintOrder, getBlueprint } from './blueprints'
import type { CheckIn } from '../types'

/**
 * A8 回归：投影必须按蓝图容量钳制（多端离线各自建满后合并会超出）。
 * 保守移除 / buildsMatchFacts 的用例在 builds.test.ts，避免重复维护。
 */
function ci(i: number, bp = 'plant'): CheckIn {
  const n = String(i).padStart(4, '0')
  return {
    id: `c${n}`,
    habitId: 'h1',
    date: '2026-01-01',
    at: `2026-01-01T00:00:${(i % 60).toString().padStart(2, '0')}.000Z`,
    placedBlockId: `b${n}`,
    blueprintId: bp
  }
}

describe('rebuildBuilds 容量钳制', () => {
  it('超出蓝图块数的多余事实不再投影（事实层打卡保留）', () => {
    const capacity = getBlueprint('plant').blocks.length
    const checkIns = Array.from({ length: capacity + 6 }, (_, i) => ci(i))
    const builds = rebuildBuilds(checkIns, [])
    expect(builds).toHaveLength(capacity)
    // index 连续 0..cap-1
    expect(builds.map((b) => b.index)).toEqual(Array.from({ length: capacity }, (_, i) => i))
  })

  it('容量表覆盖完整蓝图目录（自动派生）', () => {
    expect(Object.keys(BLUEPRINT_CAPACITY)).toHaveLength(blueprintOrder.length)
    expect(blueprintOrder.length).toBeGreaterThanOrEqual(23)
  })
})
