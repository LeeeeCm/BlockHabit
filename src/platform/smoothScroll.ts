/**
 * 全局统一平滑阻尼鼠标滚轮控制器：
 * - 拦截 Windows / WebKit 原生单格滚轮粗暴瞬跳（±100~120px）
 * - 归一化为缓慢、均匀、一致的步进距离（每个滚轮齿槽步进 44px）
 * - 采用 requestAnimationFrame 物理缓动插值（lerp damping），实现平缓顺滑的恒速/缓动滚动
 * - 自动识别当前鼠标悬停的滚动容器（.dialog、.content 或任意 overflow-y 容器）
 * - 不干扰 Ctrl+滚轮缩放与 Canvas 3D 视角操作
 */

import { prefersReducedMotion } from './dom'

interface ActiveScroll {
  element: HTMLElement
  targetY: number
  currentY: number
  animId: number | null
}

let active: ActiveScroll | null = null

const MODAL_SELECTOR = '.overlay, .drop-overlay, [role="dialog"], .bottom-sheet, .drop-modal'

export function findScrollableParent(el: HTMLElement | null): HTMLElement | null {
  const modal = el?.closest(MODAL_SELECTOR) ?? null
  let curr = el
  while (curr && curr !== document.body && curr !== document.documentElement) {
    const style = window.getComputedStyle(curr)
    const oy = style.overflowY
    if ((oy === 'auto' || oy === 'scroll') && curr.scrollHeight > curr.clientHeight) {
      return curr
    }
    if (curr === modal) break
    curr = curr.parentElement
  }
  // 弹窗内部滚动到底/顶时，不得回退到弹窗后面的页面滚动容器
  if (modal) return null
  // 回退：主内容区 .content
  const content = document.querySelector('.content') as HTMLElement | null
  if (content && content.scrollHeight > content.clientHeight) return content
  return null
}

function cancelActive() {
  if (active?.animId) cancelAnimationFrame(active.animId)
  active = null
}

function tick() {
  if (!active) return
  // 插值中途用户开启「减少动态效果」：立即取消未完成的缓动（无需等待下一次滚轮输入）
  if (prefersReducedMotion()) {
    cancelActive()
    return
  }
  const { element, targetY, currentY } = active
  const diff = targetY - currentY

  // 到达目标位置精度阈值，优雅对齐结束
  if (Math.abs(diff) < 0.6) {
    element.scrollTop = targetY
    active.animId = null
    active = null
    return
  }

  // 平缓恒定插值阻尼：每帧行进剩余距离的 16%，速度平缓、节奏一致且完全无顿挫
  const nextY = currentY + diff * 0.16
  active.currentY = nextY
  element.scrollTop = nextY

  active.animId = requestAnimationFrame(tick)
}

export function initSmoothScroll(): () => void {
  if (typeof window === 'undefined') return () => {}

  const onWheel = (e: WheelEvent) => {
    // 1. 如果已有事件阻止（如 3D 画布滚轮缩放、Ctrl+滚轮网页缩放），不拦截
    if (e.defaultPrevented || e.ctrlKey) return

    // 2. 滚轮分流（D-20261119-001 / D-20261213-001 落实）：
    // 横向为主（含纯横向触控板滑动）一律交给浏览器原生，不拦截、不步进
    if (Math.abs(e.deltaX) >= Math.abs(e.deltaY)) return

    // 3. 找到当前鼠标悬停的可滚动容器；弹窗内没有可滚动区域时拦住默认行为，避免滚动背后的页面。
    // 这层「弹窗滚动链守卫」对所有纵向输入生效，包括下面交给原生平滑/减少动态效果的情形。
    const target = e.target as HTMLElement | null
    const inModal = Boolean(target?.closest(MODAL_SELECTOR))
    const scrollable = findScrollableParent(target)
    if (!scrollable) {
      if (inModal) e.preventDefault()
      return
    }

    const maxScroll = scrollable.scrollHeight - scrollable.clientHeight
    if (maxScroll <= 0) return

    // 4. 边界检查：弹窗内到达边界也必须拦住，防止滚动链回到页面
    const direction = e.deltaY > 0 ? 1 : -1
    if (direction > 0 && scrollable.scrollTop >= maxScroll - 1) {
      if (inModal) e.preventDefault()
      return
    }
    if (direction < 0 && scrollable.scrollTop <= 1) {
      if (inModal) e.preventDefault()
      return
    }

    // 5. 减少动态效果：不施加任何自定义缓动，交给浏览器原生。
    // 若切换发生在插值进行中，必须取消未决帧并清空状态 ——
    // 否则残留的 rAF 会继续写 scrollTop，与原生滚动互相拉扯
    if (prefersReducedMotion()) {
      cancelActive()
      return
    }

    // 6. 触控板等连续微位移（像素模式且不足一个齿槽）：交给原生，不放大成 44px 步进。
    // 同理：移交原生前取消进行中的自定义插值
    if (e.deltaMode === 0 && Math.abs(e.deltaY) < 40) {
      cancelActive()
      return
    }

    // 7. 到这里只剩离散鼠标滚轮：拦截原生生硬跳动，归一化为 44px 阻尼步进
    e.preventDefault()

    // 归一化步进距离：
    // Windows 鼠标滚轮单格通常为 ±100~120px，归一化为缓慢而恒定的 44px
    const STEP = 44

    if (!active || active.element !== scrollable) {
      if (active?.animId) cancelAnimationFrame(active.animId)
      active = {
        element: scrollable,
        currentY: scrollable.scrollTop,
        targetY: scrollable.scrollTop,
        animId: null
      }
    } else if (
      // 外部滚动（用户拖拽滚动条、键盘翻页、程序滚动）使插值脱离真实位置：
      // 从真实 scrollTop 重新起步，而不是把页面「拽回」陈旧的内插值
      Math.abs(scrollable.scrollTop - active.currentY) > 2 ||
      // 方向反转：丢掉旧方向的剩余动量，从真实位置重新累加
      Math.sign(active.targetY - active.currentY) === -direction
    ) {
      active.currentY = scrollable.scrollTop
      active.targetY = scrollable.scrollTop
    }

    // 累加目标滚动高度，并钳制在 [0, maxScroll] 范围内
    active.targetY = Math.max(0, Math.min(maxScroll, active.targetY + direction * STEP))

    if (!active.animId) {
      active.animId = requestAnimationFrame(tick)
    }
  }

  window.addEventListener('wheel', onWheel, { passive: false, capture: true })

  return () => {
    cancelActive()
    window.removeEventListener('wheel', onWheel, { capture: true })
  }
}
