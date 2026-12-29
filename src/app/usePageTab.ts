import { useCallback, useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import type { MobileTab } from '../components/BottomTabBar'
import { isTauriRuntime } from '../platform/runtime'
import { prefersReducedMotion } from '../platform/dom'

const order: MobileTab[] = ['today', 'build', 'showcase', 'stats']

export function usePageTab(initial: () => MobileTab) {
  const [tab, commit] = useState(initial)
  const [enter, setEnter] = useState(false)
  const requested = useRef(tab)
  const running = useRef<ViewTransition | null>(null)

  const stop = useCallback(() => {
    running.current?.skipTransition()
    running.current = null
    delete document.documentElement.dataset.pageMotion
  }, [])
  useEffect(() => stop, [stop])

  const setTab = useCallback(
    (next: MobileTab) => {
      const previous = requested.current
      if (previous === next) return
      requested.current = next
      stop()

      if (
        prefersReducedMotion() ||
        document.hidden ||
        document.querySelector('[aria-modal="true"]')
      ) {
        setEnter(false)
        commit(next)
        return
      }
      // WebView2 的双帧快照会推迟提交，沿用单页入场以免画布被重复合成。
      const windowsShell = isTauriRuntime() && /Windows NT/i.test(navigator.userAgent)
      if (windowsShell || !document.startViewTransition) {
        setEnter(true)
        commit(next)
        return
      }

      document.documentElement.dataset.pageMotion =
        order.indexOf(next) > order.indexOf(previous) ? 'forward' : 'back'
      const transition = document.startViewTransition(() => {
        // skipTransition 仍会执行更新回调。过期回调不能把页面切回去。
        if (running.current !== transition) return
        flushSync(() => commit(next))
      })
      running.current = transition
      // 连切和窗口缩放都可能让浏览器放弃快照。
      void transition.ready.catch(() => {})
      // 在过渡中继续操作时立即让出画面，避免快照盖住新打开的弹窗。
      const interrupt = () => transition.skipTransition()
      document.addEventListener('pointerdown', interrupt, { once: true, capture: true })
      const cleanup = () => {
        document.removeEventListener('pointerdown', interrupt, true)
        if (running.current === transition) {
          running.current = null
          delete document.documentElement.dataset.pageMotion
        }
      }
      void transition.finished.then(cleanup, cleanup)
    },
    [stop]
  )

  return { tab, setTab, enter }
}
