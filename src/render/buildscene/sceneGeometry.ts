import type { Blueprint } from '../../types'
import { DEFAULT_ISO_CONFIG, groundBoundsOf, rotateCoord, worldToScreen } from '../iso'

/** 整座蓝图的中心。固定旋转轴，取景范围变化时模型不会横向漂移。 */
export function blueprintCenter(blueprint: Blueprint): { cx: number; cy: number } {
  let minBx = Infinity,
    maxBx = -Infinity,
    minBy = Infinity,
    maxBy = -Infinity
  for (const b of blueprint.blocks) {
    minBx = Math.min(minBx, b.x)
    maxBx = Math.max(maxBx, b.x)
    minBy = Math.min(minBy, b.y)
    maxBy = Math.max(maxBy, b.y)
  }
  return { cx: Math.round((minBx + maxBx) / 2), cy: Math.round((minBy + maxBy) / 2) }
}

/** 蓝图或视角改变时预计算地基和积木的落位坐标，维持画家算法的顺序。 */
export function projectScene(blueprint: Blueprint, rotation: number) {
  const { cx, cy } = blueprintCenter(blueprint)
  const sortedCubes = blueprint.blocks
    .map((b, i) => {
      const { rx, ry } = rotateCoord(b.x, b.y, cx, cy, rotation)
      const { sx: px, sy: py } = worldToScreen(rx, ry, b.z, DEFAULT_ISO_CONFIG)
      return { b, i, rx, ry, px, py }
    })
    .sort((m, n) => {
      const a = m.rx + m.ry
      const c = n.rx + n.ry
      if (a !== c) return a - c
      return m.b.z - n.b.z
    })
  return { cx, cy, sortedCubes, baseBounds: groundBoundsOf(blueprint.blocks, rotation, cx, cy) }
}

/** 接触阴影只覆盖已放置块。顶部是否露出凸点还取决于上方块在当前帧是否落稳。 */
export function preparePlacedScene(
  blocks: Blueprint['blocks'],
  placedCount: number,
  rotation: number,
  cx: number,
  cy: number
) {
  const indexAt = new Map<string, number>()
  blocks.slice(0, placedCount).forEach((b, i) => indexAt.set(`${b.x},${b.y},${b.z}`, i))
  const placed = blocks.filter((_, i) => i < placedCount)

  return {
    shadowBounds: placed.length ? groundBoundsOf(placed, rotation, cx, cy) : null,
    aboveIndexByBlock: placed.map((b) => indexAt.get(`${b.x},${b.y},${b.z + 1}`))
  }
}
