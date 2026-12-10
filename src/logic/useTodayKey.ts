import { useSyncExternalStore } from 'react'
import { todayKey } from './dates'

const subscribers = new Set<() => void>()
let stopWatching: (() => void) | undefined

function subscribe(listener: () => void): () => void {
  subscribers.add(listener)
  if (!stopWatching) {
    let day = todayKey()
    const tick = () => {
      const next = todayKey()
      if (day === next) return
      day = next
      subscribers.forEach((notify) => notify())
    }
    const timer = window.setInterval(tick, 10_000)
    window.addEventListener('focus', tick)
    document.addEventListener('visibilitychange', tick)
    stopWatching = () => {
      window.clearInterval(timer)
      window.removeEventListener('focus', tick)
      document.removeEventListener('visibilitychange', tick)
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

/** 同一窗口共享日期轮询，窗口聚焦和可见性变化时立即刷新。 */
export function useTodayKey(): string {
  return useSyncExternalStore(subscribe, todayKey, todayKey)
}
