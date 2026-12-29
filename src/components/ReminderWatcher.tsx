import { useEffect } from 'react'
import { useTimerStore } from '../store/timerStore'
import { createReminderDelivery } from '../platform/reminderDelivery'
import { useDelivery } from '../platform/delivery'
import { useAppStore } from '../store/appStore'
import { useReminderStore } from '../store/reminderStore'
import { habitMetOnDay } from '../logic/checkin'
import { todayKey } from '../logic/dates'
import { scanHabitReminder } from '../logic/reminderScheduler'
import { shouldEveningNudge } from '../logic/eveningNudge'
import { getLastNudgedDay, markNudged } from '../platform/eveningNudgePrefs'
import { notify } from '../platform/notify'
import { useI18n } from '../i18n'

/** 轮询间隔：提醒粒度到分钟即可，低频省电 */
const SCAN_INTERVAL_MS = 30_000
/** 回窗补扫去重窗口 */
const WAKE_DEDUPE_MS = 2_000

/**
 * 到点提醒全局监听（仿 TimerWatcher）：
 * - 30s 轮询 + visibilitychange/focus 立即补扫（WebView 隐藏时定时器被节流的兜底）
 * - 同一批只提交一次，专注时仅留待办
 * - pending 由 ReminderDialog（合并列表）、Today 横幅、托盘 tooltip 共用
 * - 窗口藏在托盘时不做任何唤起，回窗后自然呈现（不打断为主）
 */
export function ReminderWatcher() {
  const { t } = useI18n()

  useEffect(() => {
    let disposed = false
    let lastRun = 0
    const delivery = createReminderDelivery(scan)

    function scan() {
      if (disposed) return
      lastRun = Date.now()
      const store = useAppStore.getState()
      const reminderStore = useReminderStore.getState()
      const now = new Date()
      const day = todayKey(now)
      const enabled = store.settings.remindersEnabled !== false
      const log = store.reminderLog ?? {}
      const liveHabits = store.habits.filter((h) => !h.archivedAt)

      if (!store.hydrated || store.loadFailed || store.needsUpgrade) return
      const { tracks, pending, suppressed } = reminderStore
      const previous = new Map(pending.map((item) => [item.habitId, item]))
      const nextTracks: typeof tracks = Object.create(null)
      const keep: typeof pending = []
      const fired: typeof pending = []
      let changed = false
      for (const habit of liveHabits) {
        const reminder = habit.reminder
        if (!reminder) continue
        const id = habit.id
        const old = previous.get(id)
        const sameTime = !old || (old.start === reminder.start && old.end === reminder.end)
        const metToday = habitMetOnDay(habit, store.checkIns, day)
        const skippedToday = log[id]?.date === day && log[id].action === 'skipped'
        const result = scanHabitReminder({
          now,
          day,
          habit,
          remindersEnabled: enabled,
          metToday,
          skippedToday,
          track: sameTime ? tracks[id] : undefined
        })
        nextTracks[id] = result.track
        if (result.track !== tracks[id]) changed = true
        if (result.notify) {
          fired.push({
            habitId: id,
            name: habit.name,
            stage: result.notify.stage,
            start: reminder.start,
            end: reminder.end,
            firedAt: now.getTime()
          })
        } else if (
          old &&
          sameTime &&
          result.keepPending &&
          todayKey(new Date(old.firedAt)) === day
        ) {
          keep.push(old)
        }
      }
      const tracksChanged = changed || Object.keys(nextTracks).length !== Object.keys(tracks).length
      const pendingChanged = fired.length > 0 || keep.length !== pending.length
      const foreground = document.visibilityState === 'visible' && document.hasFocus()
      const focused = Object.keys(useTimerStore.getState().sessions).length > 0
      const quiet = useDelivery.getState().quietUntil > Date.now()
      if (tracksChanged || pendingChanged) {
        useReminderStore.setState({
          tracks: tracksChanged ? nextTracks : tracks,
          pending: pendingChanged ? [...keep, ...fired] : pending,
          suppressed: fired.length ? focused || quiet : suppressed
        })
      }
      if (fired.length && !focused && !quiet)
        void delivery.dispatch(fired, t.reminder.bannerTitle(fired.length), foreground)

      // 晚间收尾提醒（D-20261110-055）：每天最多一次，只在用户显式开启后；
      // 用户正看着应用时不弹系统通知（等失焦后的下一次扫描）。
      if (store.settings.eveningNudgeEnabled === true) {
        const pendingCount = liveHabits.filter((h) => !habitMetOnDay(h, store.checkIns, day)).length
        const decision = shouldEveningNudge({
          now,
          time: store.settings.eveningNudgeTime ?? '21:00',
          enabled: true,
          remindersEnabled: enabled,
          pendingCount,
          day,
          lastNudgedDay: getLastNudgedDay()
        })
        if (
          decision.fire &&
          !foreground &&
          !focused &&
          !quiet &&
          ['smart', 'system'].includes(useDelivery.getState().channel)
        ) {
          markNudged(day)
          if (!fired.length)
            void notify('BlockHabit', t.eveningNudge.notificationBody(decision.pendingCount))
        }
      }
    }

    const unsubscribe = useAppStore.subscribe((next, prev) => {
      if (
        next.hydrated !== prev.hydrated ||
        next.habits !== prev.habits ||
        next.checkIns !== prev.checkIns ||
        next.reminderLog !== prev.reminderLog ||
        next.settings.remindersEnabled !== prev.settings.remindersEnabled
      )
        scan()
    })
    const timer = setInterval(scan, SCAN_INTERVAL_MS)
    const onWake = () => {
      if (Date.now() - lastRun > WAKE_DEDUPE_MS) scan()
    }
    document.addEventListener('visibilitychange', onWake)
    window.addEventListener('focus', onWake)
    scan()
    return () => {
      disposed = true
      unsubscribe()
      delivery.dispose()
      clearInterval(timer)
      document.removeEventListener('visibilitychange', onWake)
      window.removeEventListener('focus', onWake)
    }
  }, [t])

  return null
}
