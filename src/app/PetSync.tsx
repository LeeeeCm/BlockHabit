import { useDelivery } from '../platform/delivery'
import { inTauri } from '../platform/runtime'
import { useEffect, useRef, useState } from 'react'
import { onLocalReward } from '../store/localReward'
import { emitTo, listen } from '@tauri-apps/api/event'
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
  const lastReward = useRef<PetConfig['reward']>(undefined)
  const current = useRef<PetConfig | undefined>(undefined)
  const [reward, setReward] = useState<PetConfig['reward']>()
  const channel = useDelivery((s) => s.channel)
  useEffect(() => onLocalReward(setReward), [])
  useEffect(() => {
    let disposed = false
    const registration = listen<string>('pet-ready', ({ payload }) => {
      if (!disposed && current.current && (payload === 'pet' || payload === 'pet-menu'))
        send(current.current, payload)
    })
    // 对端可能在主窗注册完成前就已就绪。
    void registration
      .then(() => {
        if (!disposed && current.current) send(current.current)
      })
      .catch(() => {})
    return () => {
      disposed = true
      void registration.then((stop) => stop()).catch(() => {})
    }
  }, [])
  const settings = useAppStore((s) => s.settings)
  const log = useAppStore((s) => s.reminderLog)
  const pending = useReminderStore((s) => s.pending)
  const suppressed = useReminderStore((s) => s.suppressed)
  const sessions = useTimerStore((s) => s.sessions)
  const [nudgeAt, setNudgeAt] = useState<number>()
  const mode = settings.petMode ?? 'companion'
  const petBatchAt = useDelivery((s) => s.petBatchAt)
  const quietUntil = useDelivery((s) => s.quietUntil)
  const reminders =
    (!inTauri || channel !== 'silent') &&
    settings.remindersEnabled !== false &&
    quietUntil <= Date.now()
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
      if (useDelivery.getState().quietUntil <= now && claimPetNudge(now, day)) setNudgeAt(now)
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
    const due =
      reminders && !suppressed
        ? pending.filter(
            (item) => eligible.has(item.habitId) && (!inTauri || item.firedAt === petBatchAt)
          )
        : []
    const config: PetConfig = {
      day,
      focusToast: !inTauri,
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
    const fresh =
      reward && current.current && reward !== lastReward.current && quietUntil <= Date.now()
    lastReward.current = reward
    current.current = config
    send(fresh ? { ...config, reward } : config)
  }, [
    settings,
    reward,
    quietUntil,
    day,
    mode,
    reminders,
    sessions,
    pending,
    suppressed,
    total,
    unfinished,
    petBatchAt,
    canNudge,
    nudgeAt
  ])
  return null
}

function send(config: PetConfig, target?: 'pet' | 'pet-menu') {
  if (target !== 'pet-menu') void emitTo('pet', 'pet-config', config).catch(() => {})
  if (target !== 'pet')
    void emitTo('pet-menu', 'pet-config', {
      size: config.size,
      roam: config.roam,
      color: config.color,
      done: config.done,
      total: config.total
    }).catch(() => {})
}
