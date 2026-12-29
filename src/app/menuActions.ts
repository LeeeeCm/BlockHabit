import { dayCounterValue, canCheckIn, dueHabits, habitMetOnDay } from '../logic/checkin'
import { todayKey } from '../logic/dates'
import { viewSession, MAX_EXTENSIONS } from '../logic/focusSession'
import { canDelay, delayReminder } from '../store/delayReminder'
import { useAppStore } from '../store/appStore'
import { useTimerStore } from '../store/timerStore'
import { useReminderStore } from '../store/reminderStore'
import { scheduleRest } from './FocusRest'

export type QuickAction = 'check' | 'step' | 'start' | 'extend' | 'cancel' | 'finish' | 'later'
export interface QuickItem {
  name: string
  counter?: { value: number; target: number }
  token: string
  actions: QuickAction[]
}
export interface QuickSnapshot {
  items: QuickItem[]
  total: number
  done: number
  refreshAt?: number
}
export type MenuTarget = 'pet-menu' | 'tray-menu'
export interface MenuRequest {
  target: MenuTarget
  request: string
  token?: string
  action?: QuickAction
}
export interface MenuReply {
  request: string
  snapshot?: QuickSnapshot
  stale: boolean
}

function available() {
  const state = useAppStore.getState()
  return state.hydrated && !state.needsUpgrade && !state.loadFailed && !state.dataCorrupt
}
function actionsFor(id: string, kind: string | undefined, now: number) {
  const session = useTimerStore.getState().sessions[id]
  const actions: QuickAction[] = []
  if (kind !== 'focus') actions.push(kind === 'counter' ? 'step' : 'check')
  else if (!session) actions.push('start')
  else {
    const { phase } = viewSession(session, now)
    if (phase === 'ready') actions.push('finish')
    if (
      phase !== 'expired' &&
      session.startedAt <= now &&
      (session.extensions ?? 0) < MAX_EXTENSIONS
    )
      actions.push('extend')
    actions.push('cancel')
  }
  return actions
}

// Tokens exist only on the main window. A second delivery, including after a reload,
// cannot apply an already consumed counter step to a newer snapshot.
export function createMenuHandler() {
  const grants = new Map<MenuTarget, Map<string, (action: QuickAction) => boolean>>()
  return ({ target, request, token, action }: MenuRequest): MenuReply => {
    if (!available()) return { request, stale: true }
    const previous = grants.get(target)
    // 旧窗口和重放请求没有当前命令的消费权，不能使新回执里的令牌失效。
    if (token !== undefined && !previous?.has(token)) return { request, stale: true }
    const commands = new Map<string, (action: QuickAction) => boolean>()
    grants.set(target, commands)
    const stale = token !== undefined && !(action && previous?.get(token)?.(action))
    const now = Date.now()
    const day = todayKey(new Date(now))
    const state = useAppStore.getState()
    const due = dueHabits(state.habits, day)
    const reminders = useReminderStore.getState()
    const pending = new Map(reminders.pending.map((item) => [item.habitId, item]))
    const items: QuickItem[] = []
    let refreshAt = Infinity
    for (const habit of due) {
      if (habitMetOnDay(habit, state.checkIns, day)) continue
      const { id, kind, name } = habit
      const session = useTimerStore.getState().sessions[id]
      if (session) {
        const remaining = viewSession(session, now).remainingMs
        if (remaining > 0)
          refreshAt = Math.min(refreshAt, Math.max(session.startedAt, now) + remaining)
      }
      const actions = actionsFor(id, kind, now)
      const item = pending.get(id)
      if (item && canDelay(item, now)) actions.push('later')
      const key = crypto.randomUUID()
      const counter =
        kind === 'counter'
          ? { value: dayCounterValue(state.checkIns, id, day), target: habit.targetValue ?? 1 }
          : undefined
      items.push({ name, token: key, actions, counter })
      commands.set(key, (choice) => {
        const live = useAppStore.getState()
        const timers = useTimerStore.getState()
        if (
          !actions.includes(choice) ||
          todayKey(new Date()) !== day ||
          !live.habits.includes(habit) ||
          live.checkIns !== state.checkIns ||
          timers.sessions[id] !== session ||
          !canCheckIn(live.habits, live.checkIns, id, day).ok ||
          habitMetOnDay(habit, live.checkIns, day)
        )
          return false
        if (choice === 'later') return !!item && delayReminder(item)
        if (!actionsFor(id, kind, Date.now()).includes(choice)) return false
        if (choice === 'start') {
          timers.start(id, (habit.targetMinutes ?? 25) * 60000)
          return true
        }
        if (choice === 'extend') return timers.extend(id)
        if (choice === 'cancel') {
          timers.cancel(id)
          return true
        }
        const minutes = session
          ? Math.max(
              1,
              Math.round(
                (viewSession(session, Date.now()).targetMs + (session.plan?.confirmedMs ?? 0)) /
                  60000
              )
            )
          : undefined
        const result = live.checkIn(id, minutes)
        if (!result.checkInId) return false
        if (session?.plan?.finishBreak) scheduleRest(id, result.checkInId)
        if (session) timers.cancel(id)
        return true
      })
    }
    return {
      request,
      stale,
      snapshot: {
        items,
        total: due.length,
        done: due.length - items.length,
        refreshAt: Number.isFinite(refreshAt) ? refreshAt : undefined
      }
    }
  }
}
