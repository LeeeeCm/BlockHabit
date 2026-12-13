import { useEffect, useRef, useState } from 'react'
import type { BlockDef } from '../../types'
import { drawCube, paletteFromDocument } from '../../render/iso'
import { DEFAULT_ISO_CONFIG } from '../../render/isoGeometry'
import { BLOCK_T, CASCADE_FALL_FRAC, cascadeState } from '../../render/sceneMotion'
import { canvasDevicePixelRatio, prefersReducedMotion } from '../../platform/dom'

interface Props {
  /** 本次实际落下的那块积木（res.placed 的颜色/类型） */
  block: BlockDef
  bonus?: boolean
  onFinish: () => void
}

/** 画布 CSS 尺寸（D-20261213-005：40×48，DPR 缩放） */
const W = 40
const H = 48
/** 静止底边距画布底缘 */
const BOTTOM = 46
/** 由积木实宽推导的收缩比：立方体横向半宽 = tileW/2 ≈ 24，挤压态 sx 放大到 1.289，
 *  纵向 = tileH/2 + blockH = 53 锚点高度。取宽/高两方向的较小值保证不裁切。 */
const FIT = Math.min(
  (W - 2) / (DEFAULT_ISO_CONFIG.tileW * cascadeState(BLOCK_T * CASCADE_FALL_FRAC).sx),
  (H - 4) / (DEFAULT_ISO_CONFIG.tileH + DEFAULT_ISO_CONFIG.blockH)
)
/** 减少动态效果：静止积木的有界停留时长（沿用既有浮标寿命） */
const REDUCED_READ_MS = 1100
/** animationend 兜底：jsdom/极端情况下 CSS 动画事件不触发时也能卸载 */
const FALLBACK_MS = BLOCK_T + 2400

/**
 * 卡内短促落块（D-20261213-005）：
 * 与建造页同一等距投影与着色画本次落下的那块积木；
 * 时间线复用 cascadeState（BLOCK_T 快落 + 果冻回弹，底边为锚），
 * 落定后停留 --dur-scene 再在 --dur-md 内淡出（CSS 动画），animationend 后卸载。
 * 减少动态效果：静止积木停留有界时长后直接卸载。中断（卸载）时清理 rAF 与计时器。
 */
export function CardBlockDrop({ block, bonus, onFinish }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [landed, setLanded] = useState(false)
  const finishRef = useRef(onFinish)
  finishRef.current = onFinish

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const reduced = prefersReducedMotion()
    const dpr = canvasDevicePixelRatio()
    canvas.width = Math.round(W * dpr)
    canvas.height = Math.round(H * dpr)
    const ctx = canvas.getContext('2d')
    const cfg = DEFAULT_ISO_CONFIG
    const palette = ctx ? paletteFromDocument() : null
    const anchor = cfg.tileH / 2 + cfg.blockH

    function draw(z: number, sx: number, sy: number) {
      if (!ctx || !palette) return
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, W, H)
      ctx.save()
      ctx.translate(W / 2, BOTTOM - z * cfg.blockH * FIT)
      ctx.scale(FIT * sx, FIT * sy)
      drawCube(ctx, 0, -anchor, cfg, palette, {
        type: block.type,
        color: block.color,
        bonus: Boolean(bonus)
      })
      ctx.restore()
    }

    let raf: number | null = null
    let timer: number | undefined

    if (reduced) {
      // 静止积木：有界停留后直接卸载
      draw(0, 1, 1)
      timer = window.setTimeout(() => finishRef.current(), REDUCED_READ_MS)
    } else {
      const start = performance.now()
      const tick = () => {
        const elapsed = performance.now() - start
        const pose = cascadeState(elapsed)
        draw(pose.z, pose.sx, pose.sy)
        if (!pose.done) {
          raf = requestAnimationFrame(tick)
        } else {
          raf = null
          setLanded(true)
        }
      }
      raf = requestAnimationFrame(tick)
      // 兜底：CSS 动画事件缺失时也保证卸载
      timer = window.setTimeout(() => finishRef.current(), FALLBACK_MS)
    }

    // 动画中途切换到减少动态：停止续帧并画静止积木，按有界停留收口
    const media =
      typeof window.matchMedia === 'function'
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null
    let settleTimer: number | undefined
    const settleStatic = () => {
      if (media?.matches && raf !== null) {
        cancelAnimationFrame(raf)
        raf = null
        draw(0, 1, 1)
        clearTimeout(settleTimer)
        settleTimer = window.setTimeout(() => finishRef.current(), REDUCED_READ_MS)
      }
    }
    media?.addEventListener?.('change', settleStatic)

    return () => {
      if (raf !== null) cancelAnimationFrame(raf)
      clearTimeout(timer)
      clearTimeout(settleTimer)
      media?.removeEventListener?.('change', settleStatic)
    }
  }, [block, bonus])

  return (
    <div
      className={`card-block-drop${landed ? ' landed' : ''}`}
      aria-hidden
      onAnimationEnd={(e) => {
        if (e.animationName === 'card-block-drop-out') finishRef.current()
      }}
    >
      <canvas ref={canvasRef} style={{ width: W, height: H, display: 'block' }} />
    </div>
  )
}
