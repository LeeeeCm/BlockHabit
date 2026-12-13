import { memo, useMemo } from 'react'
import { HabitRow } from '../../components/HabitRow'
import { useI18n } from '../../i18n'
import { currentStreakWithResilience } from '../../logic/streak'
import { habitDoneOnDay } from '../../logic/checkin'
import type { CheckIn, CheckInResult, Habit, HabitPeriod } from '../../types'
import { PERIOD_ORDER } from './todayUtils'

interface Props {
  grouped: Map<HabitPeriod, Habit[]>
  checkIns: CheckIn[]
  now: Date
  day: string
  enableGentleDecay: boolean
  onCheck: (res: CheckInResult, habit: Habit) => void
  onNoteSaved: () => void
  onEdit: (habit: Habit) => void
}

/** 按「任意 → 早晨 → 午后 → 夜晚」分组的习惯卡片列表。 */
export const TodayHabitSections = memo(function TodayHabitSections({
  grouped,
  checkIns,
  now,
  day,
  enableGentleDecay,
  onCheck,
  onNoteSaved,
  onEdit
}: Props) {
  const { t } = useI18n()
  const sections = useMemo(
    () =>
      PERIOD_ORDER.map((period) => ({
        period,
        list: (grouped.get(period) ?? []).map((habit) => ({
          habit,
          // 周频按达标周结算，不能把两次打卡间的空白日当作休整再加一周（D-20261213-008 二轮复核）
          streak: currentStreakWithResilience(
            habit,
            checkIns,
            now,
            enableGentleDecay && habit.frequency.type !== 'weekly'
          ),
          // 自定义休息日无打卡时，今日卡片继续显示免战。
          done: habitDoneOnDay(habit, checkIns, day)
        }))
      })),
    [grouped, checkIns, now, day, enableGentleDecay]
  )

  // D-20261213-002：只有一个非空分组且是「任意时段」时不显示分组标题（标题与卡片内容重复）
  const nonEmpty = sections.filter(({ list }) => list.length > 0)
  const hideHeading = nonEmpty.length === 1 && nonEmpty[0].period === 'any'
  return sections.map(({ period, list }) => {
    if (list.length === 0) return null
    return (
      <section key={period} style={{ marginBottom: 20 }}>
        {!hideHeading && (
          <div
            style={{
              fontSize: 'var(--fs-small)',
              color: 'var(--ink-2)',
              letterSpacing: '0.14em',
              margin: '4px 2px 10px'
            }}
          >
            {t.today.periods[period]}
          </div>
        )}
        <div className="habit-grid">
          {list.map(({ habit, streak, done }) => (
            <HabitRow
              key={habit.id}
              habit={habit}
              day={day}
              done={done}
              streak={streak.streak}
              inRestPeriod={streak.inRestPeriod}
              resilienceProtected={streak.protectedContinuation === true}
              onCheck={onCheck}
              onNoteSaved={onNoteSaved}
              onEdit={onEdit}
              domId={`habit-${habit.id}`}
            />
          ))}
        </div>
      </section>
    )
  })
})
