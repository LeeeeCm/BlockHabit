import type { Habit } from '../types'
import { habitMetOnDay, canCheckIn } from '../logic/checkin'
import { emitTo, listen } from '@tauri-apps/api/event'
import { invoke } from '@tauri-apps/api/core'
import { useReminderStore, type PendingReminder } from '../store/reminderStore'
import { useTimerStore } from '../store/timerStore'
import { useAppStore } from '../store/appStore'
import { useDelivery, canInterrupt } from './delivery'
import { notify } from './notify'
import { inTauri } from './runtime'
import { todayKey } from '../logic/dates'
import { canDelay, delayReminder } from '../store/delayReminder'
import { petOpenMain } from './petWindow'
import { playReminderChime } from '../audio/sound'

export function createReminderDelivery(scan: () => void) {
  let active: { id: string; revealed?: Habit; items: PendingReminder[] } | undefined
  let disposed = false
  const valid = (items: PendingReminder[]) => {
    const { pending } = useReminderStore.getState()
    const day = todayKey(new Date())
    return (
      !disposed &&
      items.every((item) => pending.includes(item) && todayKey(new Date(item.firedAt)) === day)
    )
  }
  const invalidate = () => {
    if (!active) return
    const batch = active.id
    active = undefined
    void invoke('dismiss_reminder_card', { batch }).catch(() => {})
  }
  const cancel = useReminderStore.subscribe(() => {
    if (active && !valid(active.items)) invalidate()
  })
  const stopFocus = useTimerStore.subscribe((s) => {
    if (Object.keys(s.sessions).length) invalidate()
  })
  const change = useDelivery.subscribe((next, prev) => {
    if (next.channel !== prev.channel || next.quietUntil !== prev.quietUntil) invalidate()
  })
  const reg = inTauri
    ? listen<{ batch: string; action: string }>('card-action', ({ payload }) => {
        if (!active || disposed || payload?.batch !== active.id) return
        const card = active
        const { items } = card
        scan()
        if (active !== card || !valid(items)) return
        const state = useAppStore.getState()
        const habit = state.habits.find((h) => h.id === items[0].habitId)
        const eligible =
          items.length === 1 &&
          state.hydrated &&
          !state.needsUpgrade &&
          !state.dataCorrupt &&
          !state.loadFailed &&
          state.settings.remindersEnabled !== false &&
          habit &&
          !habit.archivedAt &&
          (habit.kind ?? 'instant') === 'instant' &&
          habit.name === items[0].name &&
          habit.reminder?.start === items[0].start &&
          habit.reminder.end === items[0].end &&
          !habitMetOnDay(habit, state.checkIns, todayKey()) &&
          canCheckIn(state.habits, state.checkIns, habit.id, todayKey()).ok
        if (payload.action === 'reveal') {
          card.revealed = eligible ? habit : undefined
          void emitTo('reminder-card', 'card-detail', {
            batch: card.id,
            name: card.revealed?.name
          }).catch(() => {})
          return
        }
        active = undefined
        if (
          payload.action === 'check' &&
          eligible &&
          habit &&
          card.revealed === habit &&
          state.checkIn(habit.id).checkInId
        )
          return
        if (payload.action === 'open' || payload.action === 'check') {
          useReminderStore.getState().reopen()
          void petOpenMain()
        } else if (payload.action === 'later' && items.every((item) => canDelay(item))) {
          items.forEach((item) => delayReminder(item))
        }
      })
    : undefined
  void reg?.catch(() => {})
  async function dispatch(items: PendingReminder[], body: string, foreground: boolean) {
    const { channel, quietUntil } = useDelivery.getState()
    if (quietUntil > Date.now() || channel === 'silent') return
    if (foreground) {
      playReminderChime()
      return
    }
    if (!inTauri || channel === 'system') {
      void notify('BlockHabit', body)
      return
    }
    const accepted = await canInterrupt()
    if (
      !valid(items) ||
      useDelivery.getState().channel !== channel ||
      useDelivery.getState().quietUntil > Date.now() ||
      Object.keys(useTimerStore.getState().sessions).length
    )
      return
    if (channel === 'smart' || channel === 'pet') {
      const { settings } = useAppStore.getState()
      if (
        accepted &&
        settings.enablePet !== false &&
        settings.petMode !== 'quiet' &&
        useDelivery.getState().hiddenUntil <= Date.now()
      ) {
        useDelivery.setState({ petBatchAt: items[items.length - 1].firedAt })
      } else if (channel === 'smart') void notify('BlockHabit', body)
      return
    }
    if (!accepted) return
    if (channel === 'card') {
      const id = crypto.randomUUID()
      active = { id, items }
      try {
        const opened = await invoke<boolean>('open_reminder_card', {
          batch: id,
          count: items.length,
          later: items.every((item) => canDelay(item))
        })
        if (active?.id === id && !opened) active = undefined
        if (opened && active?.id !== id)
          void invoke('dismiss_reminder_card', { batch: id }).catch(() => {})
      } catch {
        if (active?.id === id) active = undefined
      }
      return
    }
  }
  return {
    dispatch,
    dispose() {
      disposed = true
      invalidate()
      cancel()
      change()
      stopFocus()
      void reg?.then((stop) => stop()).catch(() => {})
    }
  }
}
