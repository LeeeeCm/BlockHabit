import { describe, expect, it } from 'vitest'
import { sceneBounds, buildHoveredBlock } from './cameraGesture'
import { measureBounds } from '../framing'
import { getBlueprint } from '../../logic/blueprints'
import { blueprintCenter } from './sceneGeometry'
import type { SceneState } from './sceneTypes'

/**
 * D-20261213-004：建造页零积木按地基轮廓取景。
 * 旧行为：pc=0 取景盒 = 整座蓝图（含高度），地基虚线被挤到画布下沿；
 * 新行为：pc=0 取景盒 = 全部积木压平到 z=0 的地面包围盒，allBounds 仍是整座。
 */
function stateOf(blueprintId: string, placedCount: number): SceneState {
  return {
    blueprint: getBlueprint(blueprintId),
    rotation: 0,
    placedCount
  } as SceneState
}

describe('sceneBounds 零积木地基取景（D-20261213-004）', () => {
  const tall = 'plant' // 有明确高度（z 叠层）的蓝图
  it('前置：plant 蓝图确实存在高度叠层', () => {
    const bp = getBlueprint(tall)
    expect(Math.max(...bp.blocks.map((b) => b.z))).toBeGreaterThan(0)
  })

  it('pc=0：footprint 高度小于整座高度，maxY 与整座基本一致（地基在底部）', () => {
    const { bounds, allBounds } = sceneBounds(stateOf(tall, 0))
    const footprintH = bounds.maxY - bounds.minY
    const fullH = allBounds.maxY - allBounds.minY
    expect(footprintH).toBeLessThan(fullH)
    // 地基轮廓的底部与整座蓝图的底部在同一地面高度
    expect(Math.abs(bounds.maxY - allBounds.maxY)).toBeLessThanOrEqual(2)
    // allBounds 保持整座蓝图不变
    const bp = getBlueprint(tall)
    const { cx, cy } = blueprintCenter(bp)
    expect(allBounds).toEqual(measureBounds(bp.blocks, cx, cy, 0))
  })

  it('pc=0：footprint 水平跨度不小于整座（压平不缩水平范围）', () => {
    const { bounds, allBounds } = sceneBounds(stateOf(tall, 0))
    expect(bounds.minX).toBeLessThanOrEqual(allBounds.minX + 0.001)
    expect(bounds.maxX).toBeGreaterThanOrEqual(allBounds.maxX - 0.001)
  })

  it('pc≥1 行为不变： bounds 由已放置块与整座混合，不再是纯地基', () => {
    const bp = getBlueprint(tall)
    const one = sceneBounds(stateOf(tall, 1))
    expect(one.allBounds).toEqual(sceneBounds(stateOf(tall, 0)).allBounds)
    // pc=1 时 minY 仍反映已放置块的顶部（含块身/凸点高度），不同于纯地基取景
    const zero = sceneBounds(stateOf(tall, 0))
    const { cx, cy } = blueprintCenter(bp)
    const placed = measureBounds(bp.blocks.slice(0, 1), cx, cy, 0)
    expect(one.bounds.minY).toBeCloseTo(placed.minY, 5)
    expect(one.bounds).not.toEqual(zero.bounds)
  })
})

it('读砖时保留有效的自定义心境', () => {
  const ci = {
    id: 'entry',
    habitId: 'h1',
    date: '2026-03-01',
    at: '2026-03-01T02:00:00Z',
    moodNote: '细雨新晴'
  }
  expect(
    buildHoveredBlock(0, { x: 10, y: 10 }, { ci }, { deletedHabit: '无', bonusHabit: '全勤' })
  ).toMatchObject({ moodNote: '细雨新晴' })
})
