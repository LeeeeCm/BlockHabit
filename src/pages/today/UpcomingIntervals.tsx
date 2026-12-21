import type { Habit } from '../../types'
import { intervalOf, intervalPreview } from '../../logic/habitFrequency'
import { isHabitDueOnDay } from '../../logic/checkin'
import { useI18n } from '../../i18n'

export function UpcomingIntervals({
  habits,
  day,
  running,
  onEdit
}: {
  habits: Habit[]
  day: string
  running: ReadonlySet<string>
  onEdit: (habit: Habit) => void
}) {
  const { t } = useI18n()
  const upcoming = habits
    .flatMap((h) => {
      const interval = intervalOf(h.frequency)
      if (!interval || running.has(h.id) || isHabitDueOnDay(h, day)) return []
      const next = intervalPreview(interval, day)[0]
      return next ? [{ h, next, days: interval.days }] : []
    })
    .sort((a, b) => a.next.localeCompare(b.next))
  if (!upcoming.length) return null
  return (
    <section className="growth-stack growth-upcoming">
      <strong>{t.growth.upcoming}</strong>
      {upcoming.map(({ h, next, days }) => (
        <div className="growth-row growth-split" key={h.id}>
          <div>
            <b>{h.name}</b>
            <div className="growth-sub">
              {t.growth.cadence(days)} · {t.growth.nextDay(next)}
            </div>
          </div>
          <button className="pill-action" onClick={() => onEdit(h)}>
            {t.common.edit}
          </button>
        </div>
      ))}
    </section>
  )
}
