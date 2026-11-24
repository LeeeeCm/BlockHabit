import type { LogicalPoint, LogicalRect } from './miniWindow'

export interface PetBox {
  width: number
  height: number
}

/** 把宠物窗口限制在显示器工作区内 */
export function clampPetPoint(
  point: LogicalPoint,
  area: LogicalRect,
  box: PetBox,
  margin = 8
): LogicalPoint {
  const minX = area.x + margin
  const minY = area.y + margin
  const maxX = Math.max(minX, area.x + area.width - margin - box.width)
  const maxY = Math.max(minY, area.y + area.height - margin - box.height)
  return {
    x: Math.round(Math.min(Math.max(point.x, minX), maxX)),
    y: Math.round(Math.min(Math.max(point.y, minY), maxY))
  }
}

/** 空闲时选一个附近的新落点；随机只影响方向和距离，不越出工作区 */
export function nextRoamPoint(
  current: LogicalPoint,
  area: LogicalRect,
  box: PetBox,
  random: () => number = Math.random
): LogicalPoint {
  const direction = random() < 0.5 ? -1 : 1
  const distance = 32 + Math.round(random() * 72)
  const vertical = Math.round((random() - 0.5) * 36)
  return clampPetPoint(
    { x: current.x + direction * distance, y: current.y + vertical },
    area,
    box
  )
}
