import {
  DEFAULT_ISO_CONFIG,
  drawCube,
  drawGroundBaseWithBounds,
  drawGroundShadowWithBounds,
  paletteFromDocument,
  worldToScreen,
  type DrawCubeOptions
} from '../iso'
import { BLOCK_T, DROP_MS, animState, cascadeState } from '../sceneMotion'
import { canvasDevicePixelRatio } from '../../platform/dom'
import type { SceneRuntime } from './sceneTypes'

/**
 * 绘制单帧建造场景：
 * 地基 → 接触阴影 → 积木（级联 / 新块慢落 / 静态），
 * 末尾按动画状态决定续帧或触发 onAnimated。
 *
 * 所有可变状态都经 runtime 的 ref 实时读取，同步续帧（redraw）能立刻看到最新的
 * animRef / cascadeRef，行为与拆分前完全一致。
 */
export function drawScene(rt: SceneRuntime) {
  const canvas = rt.canvasRef.current
  if (!canvas) return
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const {
    placedCount: pc,
    animateIndex: ai,
    enableAmbient: ambient,
    enableGyroscope: gyroEnabled,
    xrayMode
  } = rt.stateRef.current
  const dpr = canvasDevicePixelRatio()
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  ctx.clearRect(0, 0, canvas.clientWidth, canvas.clientHeight)

  const palette = paletteFromDocument(undefined, ambient)
  const view = rt.viewRef.current
  const gyro = gyroEnabled ? rt.gyroOffsetRef.current : undefined
  ctx.translate(view.panX + (gyro?.x ?? 0), view.panY + (gyro?.y ?? 0))
  ctx.scale(view.scale, view.scale)

  const {
    sortedCubes: cubes,
    baseBounds,
    shadowBounds,
    aboveIndexByBlock,
    blockMetaByIndex
  } = rt.derivedRef.current
  rt.cubesRef.current = cubes

  const cfg = DEFAULT_ISO_CONFIG
  drawGroundBaseWithBounds(ctx, baseBounds, cfg, palette)
  if (shadowBounds) drawGroundShadowWithBounds(ctx, shadowBounds, cfg, palette)

  const now = performance.now()
  const anim = rt.animRef.current
  const cascade = rt.cascadeRef.current
  const dropProgress = anim ? Math.min(1, (now - anim.start) / DROP_MS) : 1
  const dropPose = anim ? animState(dropProgress) : null
  const animating = dropProgress < 1
  const cascadeElapsed = cascade ? now - cascade.start : 0

  // drawCube 同步读取选项。每块都覆写各字段，帧内共用一个对象。
  const faceOpts: DrawCubeOptions = {}
  let cascadeRunning = false
  for (const { b, i, rx, ry, px, py } of cubes) {
    if (i >= pc) continue
    const drop = i === ai && ai === pc - 1 ? dropPose : null
    const elapsed = cascade && !drop ? cascadeElapsed - cascade.starts[i] : undefined
    if (elapsed !== undefined && elapsed < 0) continue

    const aboveIdx = aboveIndexByBlock[i]
    let aboveLanded = true
    if (aboveIdx !== undefined) {
      if (cascade) {
        aboveLanded = cascadeElapsed - cascade.starts[aboveIdx] >= BLOCK_T
      } else if (anim && animating && aboveIdx === ai) {
        aboveLanded = false
      }
    }

    const meta = blockMetaByIndex.get(i)
    const ci = meta?.ci
    const hasNote = Boolean(ci?.note?.trim())
    const starred = Boolean(ci?.starred)
    const isHovered = Boolean(rt.interactiveInspect && rt.hoveredIndexRef.current === i)

    const isGlowXRay = xrayMode && hasNote
    faceOpts.type = b.type
    faceOpts.color = isGlowXRay ? palette.accent : b.color
    faceOpts.noStuds = aboveIdx !== undefined && aboveLanded
    faceOpts.hasNote = hasNote
    faceOpts.starred = starred
    faceOpts.bonus = Boolean(meta?.pb?.bonus)
    faceOpts.bonusTier = meta?.pb?.bonus
      ? meta.pb.fromHabitId === '__day__'
        ? 'attendance'
        : 'streak'
      : undefined
    faceOpts.ghost = xrayMode && !hasNote
    faceOpts.highlight = isHovered || isGlowXRay || Boolean(drop && !animating)

    // 级联铺设：逐层落下 + 果冻回弹
    const falling = elapsed === undefined || elapsed >= BLOCK_T ? null : cascadeState(elapsed)
    if (falling && !falling.done) {
      cascadeRunning = true
      if (falling.sx !== 1 || falling.sy !== 1) {
        ctx.save()
        ctx.translate(px, py + cfg.tileH / 2 + cfg.blockH - falling.z * cfg.blockH)
        ctx.scale(falling.sx, falling.sy)
        drawCube(ctx, 0, -(cfg.tileH / 2 + cfg.blockH), cfg, palette, faceOpts)
        ctx.restore()
      } else {
        const { sx, sy } = worldToScreen(rx, ry, b.z + falling.z, cfg)
        drawCube(ctx, sx, sy, cfg, palette, faceOpts)
      }
      continue
    }

    // 静态/新块路径：块自身高度 b.z + 动画偏移（zOff：下落抬升量）
    const zOff = drop?.z ?? 0
    if (drop && (drop.sx !== 1 || drop.sy !== 1)) {
      // 以静止底边为锚点缩放，抬升量只计一次
      ctx.save()
      ctx.translate(px, py + cfg.tileH / 2 + cfg.blockH - zOff * cfg.blockH)
      ctx.scale(drop.sx, drop.sy)
      drawCube(ctx, 0, -(cfg.tileH / 2 + cfg.blockH), cfg, palette, faceOpts)
      ctx.restore()
    } else {
      drawCube(ctx, px, py - zOff * cfg.blockH, cfg, palette, faceOpts)
    }
  }

  if (cascade) {
    cascadeRunning = cascadeRunning || cascadeElapsed < cascade.total
  }

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

  const scheduleNextFrame = () => {
    // T-063 / D-20261213-006 补充：页面隐藏期间不再调度绘制帧（动画基于时间轴，
    // 回到前台时按已过时间自然落定，不会「跳变重播」）；恢复由 visibilitychange 触发一次重绘
    if (typeof document !== 'undefined' && document.hidden) return
    if (rt.rafRef.current !== null) {
      cancelAnimationFrame(rt.rafRef.current)
    }
    rt.rafRef.current = requestAnimationFrame(() => {
      rt.rafRef.current = null
      rt.redraw()
    })
  }

  if (anim && animating) {
    scheduleNextFrame()
  } else if (anim) {
    rt.animRef.current = null
    rt.redraw()
    rt.onAnimatedRef.current?.()
  } else if (cascadeRunning) {
    scheduleNextFrame()
  } else if (cascade) {
    rt.cascadeRef.current = null
    rt.redraw()
  }
}
