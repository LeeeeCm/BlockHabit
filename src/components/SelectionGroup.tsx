import { useLayoutEffect, useRef, type CSSProperties, type ReactNode } from 'react'

interface Props {
  className?: 'seg' | 'tabbar' | 'bottom-tabbar' | 'apple-segmented'
  style?: CSSProperties
  'aria-label'?: string
  children: ReactNode
}

// 用布局坐标，避免把弹窗入场和按钮按压的缩放算进滑块位置。
function align(group: HTMLElement, button: HTMLElement | null) {
  if (!button || !button.offsetWidth) {
    group.removeAttribute('data-track')
    return
  }
  const style = group.style
  style.setProperty('--track-x', button.offsetLeft + 'px')
  style.setProperty('--track-y', button.offsetTop + 'px')
  style.setProperty('--track-w', button.offsetWidth + 'px')
  style.setProperty('--track-h', button.offsetHeight + 'px')
  group.setAttribute('data-track', '')
}

/** 标记只负责绘制，选中态和键盘焦点始终归原按钮，连点由 CSS 从当前帧接续。 */
export function SelectionGroup({ className = 'seg', ...props }: Props) {
  const ref = useRef<HTMLDivElement>(null)
  const active = useRef<HTMLElement | null>(null)
  const Tag = className === 'tabbar' || className === 'bottom-tabbar' ? 'nav' : 'div'

  useLayoutEffect(() => {
    const group = ref.current!
    const selected = group.querySelector<HTMLElement>(':scope > button.active')
    if (selected !== active.current) {
      active.current = selected
      align(group, selected)
    }
  })

  useLayoutEffect(() => {
    const group = ref.current!
    const sync = () => align(group, active.current)
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', sync)
      return () => window.removeEventListener('resize', sync)
    }
    // 英文标签、字体加载和窗口缩放都可能改变前一项的宽度。
    const observer = new ResizeObserver(sync)
    observer.observe(group)
    for (const button of group.querySelectorAll(':scope > button')) observer.observe(button)
    return () => observer.disconnect()
  }, [])

  return <Tag ref={ref} className={className} {...props} />
}
