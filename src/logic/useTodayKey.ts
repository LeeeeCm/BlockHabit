import { useSyncExternalStore } from 'react'
import { todayKey } from './dates'

const subscribers = new Set<() => void>()
let stopWatching: (() => void) | undefined

/** 到下一个本地午夜的毫秒数（+1s 缓冲，避免踩点竞态） */
function msUntilMidnight(): number {
  const now = new Date()
  const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 1)
  return Math.max(500, midnight.getTime() - now.getTime())
}

function subscribe(listener: () => void): () => void {
  subscribers.add(listener)
  if (!stopWatching) {
    let day = todayKey()
    let timer: number | undefined
    const tick = () => {
      const next = todayKey()
      if (day !== next) {
        day = next
        subscribers.forEach((notify) => notify())
      }
      arm()
    }
    // D-20261213-007：单次本地午夜超时替代 10s 轮询；focus/visibility 时重臂
    // （电脑休眠跨越午夜后，focus 事件保证立即校正；计时器本身只是休眠路径的兜底）
    const arm = () => {
      window.clearTimeout(timer)
      timer = window.setTimeout(tick, msUntilMidnight())
    }
    const rearm = () => tick()
    arm()
    window.addEventListener('focus', rearm)
    document.addEventListener('visibilitychange', rearm)
    stopWatching = () => {
      window.clearTimeout(timer)
      window.removeEventListener('focus', rearm)
      document.removeEventListener('visibilitychange', rearm)
    }
  }
  return () => {
    subscribers.delete(listener)
    if (subscribers.size === 0) {
      stopWatching?.()
      stopWatching = undefined
    }
  }
}

/** 同一窗口共享的日期守望：单次午夜超时 + focus/visibility 重臂；绝对时间通知守望不受影响。 */
export function useTodayKey(): string {
  return useSyncExternalStore(subscribe, todayKey, todayKey)
}
