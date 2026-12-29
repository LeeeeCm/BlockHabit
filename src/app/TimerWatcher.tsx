import { useEffect, useRef } from 'react'
import { useTransient } from '../platform/useTransient'
import { IconCheck } from '../components/Icons'
import { useAppStore } from '../store/appStore'
import { useTimerStore } from '../store/timerStore'
import { planFocusNotifications } from '../logic/focusSession'
import { useDelivery } from '../platform/delivery'
import { notify } from '../platform/notify'
import { useI18n } from '../i18n'

/**
 * 专注到点提醒（B2 / D-20261110-064）：
 * - 绝对时间判定（应用隐藏/最小化/退出都不暂停）；
 * - 到点只提醒一次，并且 **先把 notifiedAt 落盘再弹**：重启后不重复通知；
 * - 顺带 prune：已删除/已归档习惯的会话、超过 TTL 的过期会话都清掉；
 * - 不自动打卡（数据诚实），确认落块在摆件/今日页由用户完成。
 */
export function TimerWatcher() {
  const { t } = useI18n()
  const [toast, showToast] = useTransient<{ habitId: string; notifiedAt: number; msg: string }>(
    5200
  )
  const activeToast = useTimerStore(
    (s) => !!toast && s.sessions[toast.habitId]?.notifiedAt === toast.notifiedAt
  )
  const hasSession = useTimerStore((s) => Object.keys(s.sessions).length > 0)
  const canReadHabits = useAppStore((s) => s.hydrated && !s.needsUpgrade && !s.loadFailed)
  // 长生命周期 interval 里读最新引用：语言/习惯变化不需要重建定时器
  const toastRef = useRef(showToast)
  toastRef.current = showToast
  const tRef = useRef(t)
  tRef.current = t

  useEffect(() => {
    if (!hasSession || !canReadHabits) return
    const scan = () => {
      const { habits: currentHabits, hydrated, needsUpgrade, loadFailed } = useAppStore.getState()
      if (!hydrated || needsUpgrade || loadFailed) return
      const now = Date.now()
      const activeIds = new Set(currentHabits.filter((h) => !h.archivedAt).map((h) => h.id))
      useTimerStore.getState().prune(activeIds, now, { allowEmpty: true })
      // 通知计划是纯函数（logic/focusSession）：只有 ready 且未提醒的会话才进计划，
      // 这里只负责「先落盘 → 再弹」的副作用顺序。
      const plans = planFocusNotifications(useTimerStore.getState().sessions, now, activeIds)
      const silent = useDelivery.getState().quietUntil > now
      for (const plan of plans) {
        const habit = currentHabits.find((h) => h.id === plan.habitId)
        if (!habit) continue
        // 先落盘再去弹：即使进程立刻被杀，重开也不会重复通知
        useTimerStore.getState().markNotified(plan.habitId, plan.notifiedAt)
        if (silent) continue
        const msg = tRef.current.focusCompanion.notificationBody(habit.name)
        if (document.visibilityState === 'visible' && document.hasFocus())
          toastRef.current({ ...plan, msg }, 5200)
      }
      if (
        plans.length &&
        !silent &&
        useDelivery.getState().channel !== 'silent' &&
        !(document.visibilityState === 'visible' && document.hasFocus())
      ) {
        void notify('BlockHabit', tRef.current.pet.ready)
      }
    }
    scan()
    const timer = window.setInterval(scan, 1000)
    return () => window.clearInterval(timer)
  }, [canReadHabits, hasSession])

  if (!toast || !activeToast) return null
  return (
    <div
      className="toast"
      key={toast.habitId + toast.notifiedAt}
      role="status"
      style={{
        bottom: 150,
        maxWidth: '80vw',
        whiteSpace: 'nowrap',
        overflow: 'hidden',
        textOverflow: 'ellipsis'
      }}
    >
      <span
        className="accent"
        style={{
          color: 'var(--progress-green)',
          display: 'inline-flex',
          alignItems: 'center',
          verticalAlign: 'middle',
          marginRight: 5
        }}
      >
        <IconCheck size={14} />
      </span>
      {toast.msg}
    </div>
  )
}
