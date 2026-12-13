import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'

interface Props {
  /** 前 3 行立即渲染，不进观察器 */
  eager: boolean
  /** 占位可聚焦时的无障碍标签（习惯名 + 热图说明） */
  label: string
  children: ReactNode
}

/**
 * 屏外延后的热图挂载槽（D-20261213-007/T-065）：
 * 保留 128px（16+7×(13+3)）占位高度避免滚动跳动；进入视口 1 槽（128px）内才挂载，
 * 一旦挂载不再驱逐 —— 键盘漫游与补签状态随之保留；无 IntersectionObserver 回退立即渲染。
 * 占位本身可聚焦（role=group），聚焦即挂载并把焦点还给当日格（roving tabindex=0）。
 */
export function DeferredHeatmap({ eager, label, children }: Props) {
  const node = useRef<HTMLDivElement>(null)
  const focus = useRef(false)
  const [ready, setReady] = useState(() => eager || typeof IntersectionObserver === 'undefined')
  useEffect(() => {
    const el = node.current
    if (ready || !el) return
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) setReady(true)
      },
      { rootMargin: '128px 0px' }
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [ready])
  useLayoutEffect(() => {
    if (ready && focus.current) {
      focus.current = false
      node.current?.querySelector<HTMLButtonElement>('[data-heatmap-day][tabindex="0"]')?.focus()
    }
  }, [ready])
  return (
    <div ref={node} style={{ minHeight: 128, marginBottom: 14 }}>
      {ready ? (
        children
      ) : (
        <div
          tabIndex={0}
          role="group"
          aria-label={label}
          onFocus={() => {
            focus.current = true
            setReady(true)
          }}
        />
      )}
    </div>
  )
}
