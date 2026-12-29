import { todayKey } from '../logic/dates'
import { MAX_SNOOZES, parseHHmm, SNOOZE_MINUTES } from '../logic/reminderScheduler'
import { useReminderStore, type PendingReminder } from './reminderStore'

export function canDelay(item: PendingReminder, now = Date.now()) {
  const { tracks, pending } = useReminderStore.getState()
  const track = tracks[item.habitId]
  const until = new Date(now + SNOOZE_MINUTES * 60000)
  const end = item.end ? parseHHmm(item.end) : null
  return (
    !!track &&
    track.date === todayKey(until) &&
    pending.includes(item) &&
    track.snoozeCount < MAX_SNOOZES &&
    (end === null || until.getHours() * 60 + until.getMinutes() < end)
  )
}

export function delayReminder(item: PendingReminder) {
  const now = Date.now()
  const store = useReminderStore.getState()
  if (!canDelay(item, now) || !store.snooze(item.habitId, now + SNOOZE_MINUTES * 60000))
    return false
  store.dismiss(item.habitId)
  return true
}
