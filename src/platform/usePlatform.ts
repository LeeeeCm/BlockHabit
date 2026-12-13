import { useSyncExternalStore } from 'react'
import { triggerHaptic, type HapticType } from './haptics'
import { detectPlatform, type PlatformType } from './detect'

export interface UsePlatformResult {
  platform: PlatformType
  isMobile: boolean
  isDesktop: boolean
  haptic: (type?: HapticType) => void
}

// D-20261213-007 / T-067：所有消费者共享单一 window resize 监听（实测曾一个页面挂 42 个），
// 最后一个订阅者卸载时才移除。useSyncExternalStore 保证同帧一致性，避免布局闪烁。
const listeners = new Set<() => void>()
function notify() {
  listeners.forEach((fn) => fn())
}
function subscribe(fn: () => void): () => void {
  listeners.add(fn)
  if (listeners.size === 1) window.addEventListener('resize', notify)
  return () => {
    listeners.delete(fn)
    if (!listeners.size) window.removeEventListener('resize', notify)
  }
}

export function usePlatform(): UsePlatformResult {
  const platform = useSyncExternalStore(subscribe, detectPlatform, detectPlatform)
  return {
    platform,
    isMobile: platform === 'mobile',
    isDesktop: platform === 'desktop',
    haptic: triggerHaptic
  }
}
