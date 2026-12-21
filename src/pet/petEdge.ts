import { PET_EDGE_MARGIN, PET_SIZE, type PetWorkArea } from '../platform/petMotion'
import { petHitTop, petLayout } from '../render/petCanvas'
import { PEAK_HOP_LIFT } from '../render/petMotion'
import { petSizeScale, type PetSize } from './types'

const { w, h } = PET_SIZE
const layout = petLayout(w, h)
const footRoom = h - layout.floor
export const BUBBLE_HEIGHT = 20

// 存储和拖动沿用未裁剪画布的原点。把透明条计入可移动距离，底边不变。
export function petTravelArea(area: PetWorkArea, size: PetSize): PetWorkArea {
  const extra = petHitTop(w, h, petSizeScale(size), 'rest')
  return { ...area, y: area.y - extra, height: area.height + extra }
}

export function petWindowY(area: PetWorkArea, y: number) {
  return Math.max(y, Math.round(area.y + PET_EDGE_MARGIN))
}

/** 初始配置可能晚于位置恢复。识别旧版及三档尺寸保存的贴顶坐标。 */
export function wasPetAtTop(area: PetWorkArea, y: number) {
  const oldTop = Math.round(area.y + PET_EDGE_MARGIN)
  return (
    y === oldTop ||
    (['small', 'medium', 'large'] as const).some(
      (size) => y === oldTop - petHitTop(w, h, petSizeScale(size), 'rest')
    )
  )
}

export function petEdge(
  area: PetWorkArea,
  y: number,
  size: PetSize,
  phase: 'rest' | 'hop' | 'bubble'
) {
  const factor = petSizeScale(size)
  const windowY = petWindowY(area, y)
  const shift = windowY - y
  const below = phase === 'bubble' && shift >= BUBBLE_HEIGHT + PET_EDGE_MARGIN - footRoom
  const bubbleY = below ? h - BUBBLE_HEIGHT - PET_EDGE_MARGIN : PET_EDGE_MARGIN
  // 顶部留出描边空间。气泡在上方时再避开气泡，转身时按最高凸点预留。
  const reserved = phase === 'bubble' && !below ? bubbleY + BUBBLE_HEIGHT : 0
  const hopRoom = petHitTop(w, h, factor, 'hop') + footRoom - 2 - shift - reserved
  const maxLift = Math.max(0, PEAK_HOP_LIFT + hopRoom / (layout.scale * factor))
  return {
    windowY,
    shift,
    bubbleY,
    maxLift,
    top: Math.max(0, petHitTop(w, h, factor, phase) - shift),
    bottom: below ? 0 : shift
  }
}
