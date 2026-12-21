import { useEffect, useState } from 'react'
import { emitTo } from '@tauri-apps/api/event'
import { useAppStore } from '../store/appStore'
import { useReminderStore } from '../store/reminderStore'
import { useTimerStore } from '../store/timerStore'
import { viewFocusSessions } from '../logic/focusSession'
import { claimPetNudge, NUDGE_INTERVAL } from '../pet/companion'
import type { PetConfig } from '../pet/types'
import type { Habit } from '../types'

interface Props {
  day: string
  total: number
  unfinished: Habit[]
}

/** 只向本机桌宠发摘要，不把习惯名、随笔或整份计时会话传给悬浮窗。 */
export function PetSync({ day, total, unfinished }: Props) {
  const settings = useAppStore((s) => s.settings)
  const log = useAppStore((s) => s.reminderLog)
  const pending = useReminderStore((s) => s.pending)
  const suppressed = useReminderStore((s) => s.suppressed)
  const sessions = useTimerStore((s) => s.sessions)
  const [nudgeAt, setNudgeAt] = useState<number>()
  const mode = settings.petMode ?? 'companion'
  const reminders = settings.remindersEnabled !== false
  const canNudge =
    mode === 'lively' &&
    reminders &&
    pending.length === 0 &&
    Object.keys(sessions).length === 0 &&
    unfinished.some(
      (h) => !h.reminder && !(log?.[h.id]?.date === day && log[h.id].action === 'skipped')
    )

  useEffect(() => {
    if (!canNudge) return
    const timer = window.setInterval(() => {
      const now = Date.now()
      if (claimPetNudge(now, day)) setNudgeAt(now)
    }, NUDGE_INTERVAL)
    return () => window.clearInterval(timer)
  }, [canNudge, day])

  useEffect(() => {
    // TimerWatcher 在到点标记 notifiedAt，延长和取消也会更新 sessions，无需秒级 IPC。
    const primary = viewFocusSessions(sessions, Date.now()).ordered[0]
    const focus = primary
      ? {
          endsAt: sessions[primary.id].startedAt + primary.view.targetMs,
          restUntil:
            (sessions[primary.id].plan?.round ?? 1) > 1
              ? sessions[primary.id].startedAt
              : undefined,
          ready: primary.view.phase === 'ready'
        }
      : undefined
    const eligible = new Set(unfinished.filter((h) => h.reminder).map((h) => h.id))
    const due = reminders && !suppressed ? pending.filter((item) => eligible.has(item.habitId)) : []
    const config: PetConfig = {
      day,
      mode,
      reminders,
      focus,
      language: settings.language,
      size: settings.petSize ?? 'medium',
      roam: settings.petRoam !== false,
      color: settings.petColor,
      done: total - unfinished.length,
      total,
      due: due.length ? { count: due.length, firedAt: due[due.length - 1].firedAt } : undefined,
      nudgeAt: canNudge ? nudgeAt : undefined
    }
    const send = () => {
      void emitTo('pet', 'pet-config', config).catch(() => {})
      void emitTo('pet-menu', 'pet-config', {
        size: config.size,
        roam: config.roam,
        color: config.color,
        done: config.done,
        total: config.total
      }).catch(() => {})
    }
    send()
    const late = window.setTimeout(send, 600)
    return () => window.clearTimeout(late)
  }, [
    settings,
    day,
    mode,
    reminders,
    sessions,
    pending,
    suppressed,
    total,
    unfinished,
    canNudge,
    nudgeAt
  ])
  return null
}
