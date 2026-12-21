import { useState } from 'react'
import { useI18n } from '../i18n'
import { useAppStore } from '../store/appStore'
import { dayCheckInsFor } from '../logic/checkin'
import { type FocusPlan } from '../logic/focusPlan'
import { GrowthDialog } from './GrowthDialog'
import { SelectionGroup } from './SelectionGroup'

interface Props {
  day: string
  minutes: number
  mobile: boolean
  onStart: (ms: number, plan: FocusPlan) => void
}
export function FocusPlanButton(props: Props) {
  const [open, setOpen] = useState(false)
  const { t } = useI18n()
  return (
    <>
      <button
        className="pill-action"
        style={props.mobile ? { minWidth: 44, minHeight: 44, padding: '10px 14px' } : undefined}
        onClick={() => setOpen(true)}
      >
        {t.growth.plan}
      </button>
      {open && <Planner {...props} onClose={() => setOpen(false)} />}
    </>
  )
}

function Planner({ day, minutes, onStart, onClose }: Props & { onClose: () => void }) {
  const { t } = useI18n()
  const g = t.growth
  const [duration, setDuration] = useState(minutes)
  const [rounds, setRounds] = useState(1)
  const [finishBreak, setFinishBreak] = useState(true)
  const habits = useAppStore((s) => s.habits)
  const checks = useAppStore((s) => s.checkIns)
  const history = habits.flatMap((h) =>
    dayCheckInsFor(checks, h.id, day)
      .filter((c) => c.actualMinutes && !c.streakRepair)
      .map((c) => ({ name: h.name, check: c }))
  )
  return (
    <GrowthDialog
      title={g.planTitle}
      onClose={onClose}
      footer={
        <>
          <button className="btn ghost" onClick={onClose}>
            {t.common.cancel}
          </button>
          <button
            className="btn primary"
            onClick={() => {
              onClose()
              onStart(duration * 60000, { rounds, round: 1, confirmedMs: 0, finishBreak })
            }}
          >
            {g.begin(duration * rounds)}
          </button>
        </>
      }
    >
      <div className="growth-stack">
        <strong>{g.duration}</strong>
        <SelectionGroup aria-label={g.duration}>
          {[...new Set([minutes, 15, 25, 45])]
            .sort((a, b) => a - b)
            .map((n) => (
              <button
                key={n}
                aria-pressed={duration === n}
                className={duration === n ? 'active' : ''}
                onClick={() => setDuration(n)}
              >
                {n}
              </button>
            ))}
        </SelectionGroup>
        <strong>{g.rounds}</strong>
        <SelectionGroup aria-label={g.rounds}>
          {[1, 2, 3, 4].map((n) => (
            <button
              aria-pressed={n === rounds}
              key={n}
              className={n === rounds ? 'active' : ''}
              onClick={() => setRounds(n)}
            >
              {n}
            </button>
          ))}
        </SelectionGroup>
        <label className="growth-row">
          <input
            type="checkbox"
            checked={finishBreak}
            onChange={(e) => setFinishBreak(e.target.checked)}
          />
          {g.restAfter}
        </label>
        <span className="growth-sub">{g.rule}</span>
        <strong>{g.history}</strong>
        {!history.length && <span className="growth-sub">{g.empty}</span>}
        {history.map(({ name, check }) => (
          <div className="growth-row" key={check.id}>
            {name}
            <b>{t.common.timeMinutes(check.actualMinutes!)}</b>
          </div>
        ))}
      </div>
    </GrowthDialog>
  )
}
