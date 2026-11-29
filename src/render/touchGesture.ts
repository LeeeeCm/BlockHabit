export interface TouchPoint {
  clientX: number
  clientY: number
}

export interface TouchGestureState {
  startTime: number
  startX: number
  startY: number
  lastX: number
  lastY: number
  maxDisplacement: number
  isMultiTouch: boolean
  lastPinchDist: number
  lastPinchCenter: { x: number; y: number }
}

/**
 * Calculates Euclidean distance between two touch points.
 */
export function calculatePinchDistance(p1: TouchPoint, p2: TouchPoint): number {
  return Math.hypot(p1.clientX - p2.clientX, p1.clientY - p2.clientY)
}

/**
 * Calculates the midpoint between two touch points.
 */
export function calculateTouchCenter(p1: TouchPoint, p2: TouchPoint): { x: number; y: number } {
  return {
    x: (p1.clientX + p2.clientX) / 2,
    y: (p1.clientY + p2.clientY) / 2
  }
}

/**
 * Clamps a zoom scale within specified bounds (default 0.5 to 3.0).
 */
export function clampZoom(scale: number, minScale = 0.5, maxScale = 3.0): number {
  return Math.min(maxScale, Math.max(minScale, scale))
}

/* ---------------- 共享触摸手势状态机（D-20261130-143） ---------------- */

/** 单指按下：初始化手势状态（起点 = 当前位置） */
export function beginSingleTouch(point: TouchPoint): TouchGestureState {
  return {
    startTime: performance.now(),
    startX: point.clientX,
    startY: point.clientY,
    lastX: point.clientX,
    lastY: point.clientY,
    maxDisplacement: 0,
    isMultiTouch: false,
    lastPinchDist: 0,
    lastPinchCenter: { x: point.clientX, y: point.clientY }
  }
}

/** 双指按下：复用已有手势（标记多点）或新建多点手势 */
export function beginMultiTouch(
  p1: TouchPoint,
  p2: TouchPoint,
  prev: TouchGestureState | null
): TouchGestureState {
  const dist = calculatePinchDistance(p1, p2)
  const center = calculateTouchCenter(p1, p2)
  if (prev) {
    prev.isMultiTouch = true
    prev.lastPinchDist = dist
    prev.lastPinchCenter = center
    prev.maxDisplacement = 999
    return prev
  }
  return {
    startTime: performance.now(),
    startX: center.x,
    startY: center.y,
    lastX: center.x,
    lastY: center.y,
    maxDisplacement: 999,
    isMultiTouch: true,
    lastPinchDist: dist,
    lastPinchCenter: center
  }
}

/** 单指拖动：更新 last 坐标与最大位移，返回本帧增量 */
export function dragSingleTouch(
  state: TouchGestureState,
  point: TouchPoint
): { dx: number; dy: number } {
  const dx = point.clientX - state.lastX
  const dy = point.clientY - state.lastY
  state.lastX = point.clientX
  state.lastY = point.clientY
  const disp = Math.hypot(point.clientX - state.startX, point.clientY - state.startY)
  if (disp > state.maxDisplacement) state.maxDisplacement = disp
  return { dx, dy }
}

/** 兼容展台旧命名 */
export const trackSingleTouchPan = dragSingleTouch

export interface TouchListLike {
  readonly length: number
  readonly [index: number]: TouchPoint
}

/** 抬手后仍有手指留在屏上：同步剩余触点；返回是否已全部抬起 */
export function endTouchGesture(state: TouchGestureState, touches: TouchListLike): boolean {
  if (touches.length === 0) return true
  if (touches.length === 1) {
    const t = touches[0]
    state.isMultiTouch = false
    state.lastX = t.clientX
    state.lastY = t.clientY
    state.lastPinchDist = 0
    state.maxDisplacement = 999
  } else if (touches.length >= 2) {
    state.lastPinchDist = calculatePinchDistance(touches[0], touches[1])
    state.lastPinchCenter = calculateTouchCenter(touches[0], touches[1])
    state.maxDisplacement = 999
  }
  return false
}

/**
 * Determines whether a touch interaction qualifies as a quick tap (< 250ms and < 8px displacement).
 */
export function isQuickTap(
  durationMs: number,
  displacementPx: number,
  maxDuration = 250,
  maxDisplacement = 8
): boolean {
  return durationMs < maxDuration && displacementPx < maxDisplacement
}
