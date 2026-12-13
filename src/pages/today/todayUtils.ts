import type { HabitPeriod } from '../../types'
import { prefersReducedMotion } from '../../platform/dom'

/** 自上而下：任意 → 早晨 → 午后 → 夜晚 */
export const PERIOD_ORDER: HabitPeriod[] = ['any', 'morning', 'afternoon', 'evening']

/** 每张卡未决的脉冲摘除计时器：重触发时取消上一次，避免旧计时提前摘掉的新的高亮 */
const flashTimers = new WeakMap<Element, ReturnType<typeof setTimeout>>()

/** 滚动到某张习惯卡并脉冲高亮：提醒跳转与今日简报「开始第一个」共用同一套定位 */
export function focusHabitCard(id: string | null | undefined) {
  if (!id) return
  const el = document.getElementById(`habit-${id}`)
  if (!el) return
  el.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'center' })
  el.classList.add('habit-focus-flash')
  clearTimeout(flashTimers.get(el))
  flashTimers.set(
    el,
    setTimeout(() => el.classList.remove('habit-focus-flash'), 2600)
  )
}

/** 积木掉落弹窗的展示状态（Today 持有状态，弹窗只读） */
export interface DropModalState {
  /** 每次打卡的独立身份（自增序号）：以身份为 key 重挂载，关闭回调只在身份一致时生效 */
  id: number
  /** 落块所属蓝图快照（D-20261213-005）：落成后 active 已切下一蓝图，弹窗仍按快照渲染 */
  blueprintId?: string
  habitName: string
  placedCount: number
  complete: boolean
  checkInId?: string
}

/** 今日页 toast 展示状态 */
export interface TodayToast {
  text: string
  accent?: boolean
}
