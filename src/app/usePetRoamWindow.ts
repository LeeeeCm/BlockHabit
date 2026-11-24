import { useEffect } from 'react'
import {
  currentMonitor,
  getCurrentWindow,
  LogicalPosition,
  primaryMonitor
} from '@tauri-apps/api/window'
import { inTauri } from './inTauri'
import { nextRoamPoint } from '../platform/petRoam'
import { isReducedMotion } from '../platform/smoothScroll'

const FIRST_DELAY_MS = 9_000
const ROAM_BASE_MS = 11_000
const ROAM_JITTER_MS = 7_000
const ANIMATION_MS = 900

/** 空闲时让透明桌宠在工作区内散步；悬停、菜单、气泡或减少动态时暂停 */
export function usePetRoamWindow(enabled: boolean, paused: boolean) {
  useEffect(() => {
    if (!inTauri || !enabled || paused || isReducedMotion()) return
    let cancelled = false
    let timer = 0
    let frame = 0

    const schedule = (delay: number) => {
      timer = window.setTimeout(() => void roam(), delay)
    }

    const roam = async () => {
      if (cancelled) return
      try {
        const win = getCurrentWindow()
        const [position, size, factor, monitor] = await Promise.all([
          win.outerPosition(),
          win.outerSize(),
          win.scaleFactor().catch(() => 1),
          currentMonitor().catch(() => null).then((m) => m ?? primaryMonitor().catch(() => null))
        ])
        if (cancelled || !monitor) return
        const scale = factor || 1
        const area = {
          x: monitor.workArea.position.x / scale,
          y: monitor.workArea.position.y / scale,
          width: monitor.workArea.size.width / scale,
          height: monitor.workArea.size.height / scale
        }
        const box = { width: size.width / scale, height: size.height / scale }
        const from = { x: position.x / scale, y: position.y / scale }
        const target = nextRoamPoint(from, area, box)
        const startedAt = performance.now()
        const step = (now: number) => {
          if (cancelled) return
          const t = Math.min(1, (now - startedAt) / ANIMATION_MS)
          const eased = t * t * (3 - 2 * t)
          const x = from.x + (target.x - from.x) * eased
          const y = from.y + (target.y - from.y) * eased
          void win.setPosition(new LogicalPosition(Math.round(x), Math.round(y))).catch(() => {})
          if (t < 1) frame = requestAnimationFrame(step)
        }
        frame = requestAnimationFrame(step)
      } finally {
        if (!cancelled) schedule(ROAM_BASE_MS + Math.round(Math.random() * ROAM_JITTER_MS))
      }
    }

    schedule(FIRST_DELAY_MS)
    return () => {
      cancelled = true
      window.clearTimeout(timer)
      cancelAnimationFrame(frame)
    }
  }, [enabled, paused])
}
