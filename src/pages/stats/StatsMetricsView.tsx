import { memo, useCallback, useMemo } from 'react'
import type { CheckIn, Habit } from '../../types'
import type { TranslationSchema } from '../../i18n/types'
import { Heatmap } from '../../components/Heatmap'
import { IconNote } from '../../components/Icons'
import { REPAIR_WINDOW_DAYS } from '../../logic/repairBricks'
import { dayCheckInsFor } from '../../logic/checkin'
import { checkInIndexOf, liveCheckInsOf } from '../../logic/checkInIndex'
import { DeferredHeatmap } from './DeferredHeatmap'
import { daysBetweenKeys } from '../../logic/dates'
import { bestStreak, currentStreak } from '../../logic/streak'
import type { RepairTarget, StatsRow } from './types'

interface Props {
  t: TranslationSchema
  habits: Habit[]
  checkIns: CheckIn[]
  now: Date
  today: string
  repairBricks: number
  onRequestRepair: (target: RepairTarget) => void
  onRefreshRepair: () => void
  onToast: (message: string, durationMs?: number) => void
}

/** 指标视图：每个习惯一张热图卡片 + 连击/次数/专注 + 近期随笔 */
export const StatsMetricsView = memo(function StatsMetricsView({
  t,
  habits,
  checkIns,
  now,
  today,
  repairBricks,
  onRequestRepair,
  onRefreshRepair,
  onToast
}: Props) {
  const rows = useMemo<StatsRow[]>(() => {
    // D-20261213-007：走共享打卡索引，不再按习惯重新 grouping 整表
    const index = checkInIndexOf(checkIns)
    return habits.map((habit) => {
      const liveRecords = liveCheckInsOf(index, habit.id)
      // 随笔只统计存活记录：墓碑（deletedAt）不得出现在列表里
      const notes = liveRecords
        .filter((record) => record.note?.trim())
        .sort((a, b) => (b.date > a.date ? 1 : -1))
        .slice(0, 3)
      return {
        habit,
        current: currentStreak(habit, checkIns, now),
        best: bestStreak(habit, checkIns),
        total: liveRecords.length,
        totalMinutes: liveRecords.reduce(
          (sum, record) => sum + (record.actualMinutes ?? habit.targetMinutes ?? 0),
          0
        ),
        notes
      }
    })
  }, [habits, checkIns, now])
  const requestRepair = useCallback(
    (habit: Habit, day: string) => {
      const diffDays = daysBetweenKeys(day, today)
      if (dayCheckInsFor(checkIns, habit.id, day).length > 0) return
      if (diffDays > REPAIR_WINDOW_DAYS || diffDays < 0) {
        onToast(t.stats.repairLimitToast, 2200)
        return
      }
      if (repairBricks <= 0) {
        // 月初第一次进来可能还没结算，触发一次并提示。
        onRefreshRepair()
        onToast(t.stats.repairNoBricksToast, 2600)
        return
      }
      onRequestRepair({ habitId: habit.id, habitName: habit.name, date: day })
    },
    [checkIns, today, repairBricks, onRefreshRepair, onRequestRepair, onToast, t]
  )

  if (rows.length === 0) {
    return (
      <div style={{ color: 'var(--ink-2)', fontSize: 'var(--fs-subhead)' }}>{t.stats.empty}</div>
    )
  }

  return (
    <div>
      {rows.map(({ habit, current, best, total, totalMinutes, notes }, rowIndex) => (
        <div
          key={habit.id}
          className="card"
          style={{
            padding: '16px 18px',
            marginBottom: 14
          }}
        >
          <DeferredHeatmap eager={rowIndex < 3} label={`${habit.name} · ${t.stats.heatmapLabel}`}>
            <HabitHeatmap
              habit={habit}
              habits={habits}
              checkIns={checkIns}
              onRequestRepair={requestRepair}
            />
          </DeferredHeatmap>
          <div
            className="stats-metric-row"
            style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}
          >
            <div>
              {/* 不断行的长名任意处折行，不再溢出卡片（D-20261213-007） */}
              <div style={{ fontSize: 'var(--fs-title)', overflowWrap: 'anywhere' }}>
                {habit.name}
              </div>
              <div style={{ fontSize: 'var(--fs-small)', color: 'var(--ink-2)' }}>
                {habit.frequency.type === 'daily'
                  ? habit.frequency.interval
                    ? t.growth.cadence(habit.frequency.interval.days)
                    : t.today.freqDaily
                  : habit.frequency.type === 'weekly'
                    ? t.today.freqWeekly(habit.frequency.times)
                    : t.today.freqCustom(
                        habit.frequency.days.map((d) => t.common.weekdaysShort[d - 1])
                      )}
              </div>
            </div>
            {totalMinutes > 0 && (
              <Stat
                label={t.stats.metric.focusTime}
                value={
                  totalMinutes >= 60
                    ? t.stats.metric.hours((totalMinutes / 60).toFixed(1))
                    : t.stats.metric.minutes(totalMinutes)
                }
              />
            )}
            <Stat
              label={t.stats.metric.currentStreak}
              value={current}
              accent={current > 0 && current % 7 === 0}
            />
            <Stat
              label={t.stats.metric.bestStreak}
              value={best}
              title={t.stats.bestStreak(best, habit.frequency.type === 'weekly')}
            />
            <Stat label={t.stats.metric.totalCheckIns} value={total} />
          </div>

          {notes.length > 0 && (
            <div style={{ marginTop: 12, paddingTop: 10, borderTop: '1px dashed var(--line)' }}>
              <div
                style={{
                  fontSize: 'var(--fs-caption)',
                  color: 'var(--ink-2)',
                  marginBottom: 6,
                  fontWeight: 600,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5
                }}
              >
                <IconNote size={13} style={{ color: 'var(--ink-2)', flexShrink: 0 }} />
                <span>{t.stats.recentReflections}</span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                {notes.map((n) => (
                  <div
                    key={n.id}
                    style={{
                      fontSize: 'var(--fs-small)',
                      color: 'var(--ink)',
                      display: 'flex',
                      gap: 8,
                      alignItems: 'baseline'
                    }}
                  >
                    <span
                      style={{
                        fontSize: 'var(--fs-caption)',
                        color: 'var(--ink-2)',
                        flexShrink: 0
                      }}
                    >
                      {n.date}
                    </span>
                    <span style={{ minWidth: 0, wordBreak: 'break-word', opacity: 0.88 }}>
                      {n.note}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      ))}
    </div>
  )
})

const HabitHeatmap = memo(function HabitHeatmap({
  habit,
  habits,
  checkIns,
  onRequestRepair
}: {
  habit: Habit
  habits: Habit[]
  checkIns: CheckIn[]
  onRequestRepair: (habit: Habit, day: string) => void
}) {
  const onDayClick = useCallback(
    (day: string) => onRequestRepair(habit, day),
    [habit, onRequestRepair]
  )
  return (
    <Heatmap
      habits={habits}
      checkIns={checkIns}
      habitId={habit.id}
      cell={13}
      weeks={13}
      onDayClick={onDayClick}
    />
  )
})

function Stat({
  label,
  value,
  accent = false,
  title
}: {
  label: string
  value: number | string
  accent?: boolean
  title?: string
}) {
  return (
    <div style={{ textAlign: 'center' }} title={title}>
      <div
        style={{
          fontSize: 'var(--fs-heading)',
          fontWeight: 700,
          color: accent ? 'var(--progress-green)' : 'var(--ink)'
        }}
      >
        {value}
      </div>
      <div style={{ fontSize: 'var(--fs-caption)', color: 'var(--ink-2)' }}>{label}</div>
    </div>
  )
}
