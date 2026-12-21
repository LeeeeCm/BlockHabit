import { useMemo, useState } from 'react'
import { periodReview, type Period } from '../../logic/periodReview'
import { useI18n } from '../../i18n'
import { useAppStore } from '../../store/appStore'
import { TimeWheelPicker } from '../../components/TimeWheelPicker'
import { SelectionGroup } from '../../components/SelectionGroup'
import type { Habit, CheckIn } from '../../types'
import '../../components/growth.css'

function ReminderIdea({ habit, count }: { habit: Habit; count: number }) {
  const { t } = useI18n()
  const g = t.growth
  const [time, setTime] = useState(habit.reminder?.start ?? '20:00')
  const [status, setStatus] = useState<'open' | 'dismissed' | 'saved'>('open')
  const end = habit.reminder?.end
  const invalid = !/^([01]\d|2[0-3]):[0-5]\d$/.test(time) || !!(end && time >= end)
  if (status === 'dismissed') return null
  if (status === 'saved') return <div role="status">{g.saved(time)}</div>
  return (
    <div className="growth-stack growth-rule">
      <strong>{g.idea(habit.name, count)}</strong>
      <div className="growth-row review-reminder">
        <TimeWheelPicker
          value={time}
          onChange={setTime}
          ariaLabel={t.habitDialog.reminderStart}
          hourLabel={t.eveningNudge.pickerHour}
          minuteLabel={t.eveningNudge.pickerMinute}
        />
        <div className="growth-row">
          <button
            className="btn primary"
            disabled={invalid || time === habit.reminder?.start}
            onClick={() => {
              const store = useAppStore.getState()
              if (store.habits.find((h) => h.id === habit.id) !== habit) return
              store.updateHabit(habit.id, { reminder: { ...habit.reminder, start: time } })
              setStatus('saved')
            }}
          >
            {g.change}
          </button>
          <button className="btn ghost" onClick={() => setStatus('dismissed')}>
            {t.common.skip}
          </button>
        </div>
      </div>
      {end && <span className="growth-sub">{g.before(end)}</span>}
    </div>
  )
}

export function PeriodReview({
  habits,
  checks,
  today
}: {
  habits: Habit[]
  checks: CheckIn[]
  today: string
}) {
  const { t } = useI18n()
  const g = t.growth
  const [period, setPeriod] = useState<Period>('week')
  const [offset, setOffset] = useState(0)
  const {
    current: r,
    previous: p,
    trend
  } = useMemo(
    () => periodReview(habits, checks, today, period, offset),
    [habits, checks, today, period, offset]
  )
  const [selected, setSelected] = useState('')
  const row = r.days.find((d) => d.date === selected) ?? r.days.at(-1)!
  const signed = (v: number) => (v > 0 ? '+' + v : String(v))
  const metrics = [
    [g.daily, r.met + ' / ' + r.due, signed(r.met - p.met) + ' / ' + signed(r.due - p.due)],
    [
      g.rate,
      r.rate === null ? '—' : r.rate + '%',
      r.rate === null || p.rate === null ? '—' : g.points(signed(r.rate - p.rate))
    ],
    [g.focus, r.minutes, signed(r.minutes - p.minutes)]
  ]
  return (
    <div className="card growth-stack growth-review">
      <div className="growth-row growth-split">
        <SelectionGroup>
          {(['week', 'month'] as const).map((v) => (
            <button
              key={v}
              className={v === period ? 'active' : ''}
              aria-pressed={v === period}
              onClick={() => {
                setPeriod(v)
                setOffset(0)
                setSelected('')
              }}
            >
              {g[v]}
            </button>
          ))}
        </SelectionGroup>
        <div className="growth-row">
          <button
            className="pill-action"
            disabled={offset <= -1200}
            onClick={() => setOffset((x) => x - 1)}
          >
            {g.prev}
          </button>
          <button className="pill-action" disabled={!offset} onClick={() => setOffset(0)}>
            {g.current}
          </button>
          <button
            className="pill-action"
            disabled={!offset}
            onClick={() => setOffset((x) => x + 1)}
          >
            {g.next}
          </button>
        </div>
      </div>
      <div key={r.from + period} className="growth-stack motion-section">
        <div>
          <strong>
            {r.from} – {r.to}
          </strong>
          <div className="growth-sub">
            {g.compared} {p.from} – {p.to}
          </div>
        </div>
        <div className="growth-grid">
          {metrics.map(([label, value, diff]) => (
            <div key={label} className="growth-metric">
              <span className="growth-sub">{label}</span>
              <b>{value}</b>
              <span className="growth-sub">{diff}</span>
            </div>
          ))}
        </div>
        <div className="growth-sub">{g.basis}</div>
        {trend.length > 0 && (
          <>
            <strong>{g.trend}</strong>
            <div className="growth-trend">
              {trend.map((m) => (
                <button
                  key={m.month}
                  title={m.month}
                  aria-label={m.month + ' ' + (m.rate === null ? '—' : m.rate + '%')}
                  aria-pressed={offset === m.offset}
                  onClick={() => setOffset(m.offset)}
                >
                  <b>{m.rate === null ? '—' : m.rate + '%'}</b>
                  <div className="growth-bar">
                    <span style={{ height: (m.rate ?? 0) + '%' }} />
                  </div>
                  {m.month.slice(5)}
                </button>
              ))}
            </div>
          </>
        )}
        <div className="growth-days">
          {r.days.map((d) => (
            <button
              key={d.date}
              className="growth-day"
              aria-pressed={d === row}
              aria-label={d.date + ' ' + d.met + '/' + d.due}
              onClick={() => setSelected(d.date)}
            >
              <b>{Number(d.date.slice(-2))}</b>
              <span>{d.due ? d.met + '/' + d.due : '—'}</span>
            </button>
          ))}
        </div>
        <div className="growth-stack growth-rule motion-section" key={row.date}>
          <div className="growth-row growth-split">
            <strong>{row.date}</strong>
            <span>{t.common.timeMinutes(row.minutes)}</span>
          </div>
          {row.items.length === 0 && <span className="growth-sub">{g.empty}</span>}
          {row.items.map((item) => (
            <div key={item.id}>
              <div className="growth-row growth-split">
                <span>{item.name}</span>
                <b>
                  {item.minutes ? t.common.timeMinutes(item.minutes) + ' · ' : ''}
                  {!item.due && !item.weekly ? g.extra : item.met ? g.met : g.pending}
                </b>
              </div>
              {item.notes.map((note, i) => (
                <div key={i} className="growth-sub">
                  {note}
                </div>
              ))}
            </div>
          ))}
        </div>
        {r.weekly.length > 0 && (
          <div className="growth-stack growth-rule">
            <strong>{g.weekly}</strong>
            {period === 'month' && <span className="growth-sub">{g.weekRule}</span>}
            {r.weekly.map((w, i) => (
              <div className="growth-row growth-split" key={i}>
                <span>
                  {w.week} · {w.name}
                </span>
                <b>
                  {w.met} / {w.goal}
                </b>
              </div>
            ))}
          </div>
        )}
        {r.suggestion && offset === 0 && (
          <ReminderIdea key={r.suggestion[0].id} habit={r.suggestion[0]} count={r.suggestion[1]} />
        )}
      </div>
    </div>
  )
}
