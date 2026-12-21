import {
  memo,
  useCallback,
  useMemo,
  useState,
  type KeyboardEvent,
  type MouseEvent,
  type SyntheticEvent
} from 'react'
import type { CheckIn, Habit } from '../types'
import { addDays, dateKey, parseKey, weekStart } from '../logic/dates'
import {
  dayCompletionRatio,
  habitActiveOnDay,
  habitMetOnDay,
  isHabitDueOnDay
} from '../logic/checkin'
import { useTodayKey } from '../logic/useTodayKey'
import { useI18n } from '../i18n'

interface Props {
  habits: Habit[]
  checkIns: CheckIn[]
  weeks?: number
  /** 只看单个习惯（用于习惯统计卡）：绿=当天完成 */
  habitId?: string
  cell?: number
  onDayClick?: (day: string) => void
}

const navigation = new Map<string, number | 'home' | 'end'>([
  ['ArrowUp', -1],
  ['ArrowDown', 1],
  ['ArrowLeft', -7],
  ['ArrowRight', 7],
  ['Home', 'home'],
  ['End', 'end']
])

/**
 * 热图单元格底色：**完成绿**（D-20261124-090，人类要求）。
 *
 * 取代 D-20261110-035 的灰阶方案：打卡成功的格子不再用墨色，改用状态绿 `--progress-green`；
 * 部分完成按完成度递增绿色浓度，全完成日满亮。仍不引入第二套色相（蓝仍不参与热图）。
 */
export function cellColor(ratio: number, future: boolean): string {
  if (future || ratio < 0) return 'transparent'
  if (ratio >= 1) return 'var(--progress-green)' // 全完成日：满亮绿
  if (ratio <= 0) return 'var(--line)' // 空：底板灰
  // 部分完成：用完成绿按比例叠在卡片底色上，深浅随完成度递增（两个主题都成立）
  const mix = Math.round(15 + ratio * 60)
  return `color-mix(in srgb, var(--progress-green) ${mix}%, var(--surface))`
}

/** 日历热图：列=周，行=周一..周日；圆角单元格，灰阶点亮、全完成日满亮 */
export const Heatmap = memo(function Heatmap({
  habits,
  checkIns,
  weeks = 13,
  habitId,
  cell,
  onDayClick
}: Props) {
  const { t } = useI18n()
  const today = useTodayKey()
  const CELL = cell ?? 19
  const GAP = cell ? Math.max(3, Math.round(cell * 0.22)) : 5

  /** roving tabindex（C5）：整张热图只占 1 个 tab 停留点，方向键在格子间移动。
   * 13 周 × 7 天 = 91 个格子若全部进 tab 序列，多习惯统计页会有 500+ 个停留点，键盘用户永远走不出去。 */
  const [focusKey, setFocusKey] = useState<string | null>(null)
  const [inspected, setInspected] = useState<{ week: string; days: string[] } | null>(null)
  const habit = habitId ? habits.find((item) => item.id === habitId) : undefined
  const ratioOf = useCallback(
    (key: string): number => {
      if (!habitId) return dayCompletionRatio(habits, checkIns, key)
      if (!habit || !habitActiveOnDay(habit, key)) return -1
      return habitMetOnDay(habit, checkIns, key) ? 1 : 0
    },
    [habitId, habit, habits, checkIns]
  )

  const { columns, allKeys, thisWeek } = useMemo(() => {
    const thisMonday = weekStart(parseKey(today))
    const cols: Array<{
      key: string
      month: string
      days: Array<{ key: string; ratio: number; future: boolean }>
    }> = []
    let lastMonth = ''
    for (let w = weeks - 1; w >= 0; w--) {
      const monday = addDays(thisMonday, -7 * w)
      const m = `${monday.getFullYear()}.${String(monday.getMonth() + 1).padStart(2, '0')}`
      const monthLabel = m !== lastMonth ? m : ''
      lastMonth = m
      const days = Array.from({ length: 7 }, (_, d) => {
        const key = dateKey(addDays(monday, d))
        const future = key > today
        return { key, ratio: future ? -1 : ratioOf(key), future }
      })
      cols.push({ key: dateKey(monday), month: monthLabel, days })
    }
    return {
      columns: cols,
      allKeys: cols.flatMap((col) => col.days.map((day) => day.key)),
      thisWeek: dateKey(thisMonday)
    }
  }, [ratioOf, today, weeks])

  // 未来格的显示固定为透明。读取该格时才派生原有提示，例如已满足周配额。
  const inspectedRatios = useMemo(
    () =>
      inspected?.week === thisWeek
        ? new Map(inspected.days.filter((key) => key > today).map((key) => [key, ratioOf(key)]))
        : undefined,
    [inspected, ratioOf, thisWeek, today]
  )
  const currentKey = focusKey && allKeys.includes(focusKey) ? focusKey : today
  const inspectDay = useCallback(
    (e: SyntheticEvent<HTMLDivElement>) => {
      if (!(e.target instanceof HTMLButtonElement)) return
      const key = e.target.dataset.heatmapDay
      if (!key || key <= today) return
      setInspected((prev) => {
        if (prev?.week !== thisWeek) return { week: thisWeek, days: [key] }
        if (prev.days.includes(key)) return prev
        return { week: thisWeek, days: [...prev.days, key] }
      })
    },
    [thisWeek, today]
  )
  const onCellClick = useCallback(
    (e: MouseEvent<HTMLDivElement>) => {
      if (!(e.target instanceof HTMLButtonElement)) return
      const key = e.target.dataset.heatmapDay
      if (key && e.target.getAttribute('aria-disabled') === 'false') onDayClick?.(key)
    },
    [onDayClick]
  )
  const onCellKeyDown = useCallback(
    (e: KeyboardEvent<HTMLDivElement>) => {
      if (!(e.target instanceof HTMLButtonElement) || !e.target.dataset.heatmapDay) return
      const delta = navigation.get(e.key)
      if (delta === undefined) return
      e.preventDefault()
      const i = allKeys.indexOf(currentKey)
      if (i < 0) return
      const first = Math.floor(i / 7) * 7
      const next = allKeys[delta === 'home' ? first : delta === 'end' ? first + 6 : i + delta]
      if (!next) return
      setFocusKey(next)
      e.currentTarget.querySelector<HTMLButtonElement>(`[data-heatmap-day="${next}"]`)?.focus()
    },
    [allKeys, currentKey]
  )

  return (
    <div
      role="group"
      aria-label={t.stats.heatmapLabel}
      onClick={onCellClick}
      onKeyDown={onCellKeyDown}
      onMouseOver={inspectDay}
      onFocus={inspectDay}
    >
      <div style={{ display: 'flex', gap: GAP, justifyContent: 'center' }}>
        {columns.map((col) => (
          <div key={col.key} style={{ display: 'flex', flexDirection: 'column', gap: GAP }}>
            <div
              style={{
                height: 16,
                fontSize: 'var(--fs-caption)',
                color: 'var(--ink-2)',
                whiteSpace: 'nowrap'
              }}
            >
              {col.month}
            </div>
            {col.days.map((d) => {
              const intervalRest =
                habit?.frequency.type === 'daily' &&
                habit.frequency.interval &&
                !isHabitDueOnDay(habit, d.key)
              const clickable = !d.future && !intervalRest && d.ratio < 1 && Boolean(onDayClick)
              const ratio = inspectedRatios?.get(d.key) ?? d.ratio
              const label = `${d.key}${ratio >= 0 ? (habitId ? (ratio >= 1 ? ` · ${t.stats.heatmapDone}` : ` · ${t.stats.heatmapRepair}`) : ` · ${Math.round(ratio * 100)}%`) : ''}`
              return (
                <button
                  key={d.key}
                  type="button"
                  data-heatmap-day={d.key}
                  tabIndex={d.key === currentKey ? 0 : -1}
                  // 不用 disabled：禁用按钮既无法聚焦也无法被读屏浏览；用 aria-disabled 表达「不可操作」
                  aria-disabled={!clickable}
                  aria-current={d.key === today ? 'date' : undefined}
                  aria-label={label}
                  title={label}
                  style={{
                    width: CELL,
                    height: CELL,
                    borderRadius: Math.max(4, Math.round(CELL * 0.28)),
                    background: cellColor(d.ratio, d.future),
                    border: d.future
                      ? 'none'
                      : '1px solid color-mix(in srgb, var(--ink) 8%, transparent)',
                    cursor: clickable ? 'pointer' : 'default',
                    padding: 0
                  }}
                />
              )
            })}
          </div>
        ))}
      </div>
    </div>
  )
})
