import { useState, useEffect } from 'react'
import { create } from 'zustand'
import { useAppStore } from '../store/appStore'
import { useTimerStore } from '../store/timerStore'
import { BREAK_MS } from '../logic/focusPlan'
import { formatRemaining } from '../logic/focusSession'
import { checkInIndexOf, liveCheckInsOf } from '../logic/checkInIndex'
import { useI18n } from '../i18n'

interface Rest {
  habitId: string
  checkInId: string
  until: number
}
const key = 'blockhabit.focusBreak.v1'
function restore(): Rest | null {
  try {
    const item = JSON.parse(localStorage.getItem(key) ?? 'null')
    if (
      typeof item?.habitId === 'string' &&
      typeof item.checkInId === 'string' &&
      Number.isFinite(item.until) &&
      item.until > Date.now() &&
      item.until <= Date.now() + BREAK_MS
    )
      return item
  } catch {
    /* 本机存储不可用 */
  }
  return null
}
const useRest = create<{ rest: Rest | null }>(() => ({ rest: restore() }))
function save(rest: Rest | null) {
  useRest.setState({ rest })
  try {
    if (rest) localStorage.setItem(key, JSON.stringify(rest))
    else localStorage.removeItem(key)
  } catch {
    /* 仍保留内存中的计时 */
  }
}

export function scheduleRest(habitId: string, checkInId: string) {
  save({ habitId, checkInId, until: Date.now() + BREAK_MS })
}

export function FocusRest() {
  const rest = useRest((s) => s.rest)
  return rest ? <Countdown key={rest.checkInId} rest={rest} /> : null
}
function Countdown({ rest }: { rest: Rest }) {
  const { t } = useI18n()
  const [now, setNow] = useState(Date.now)
  const live = useAppStore((s) =>
    liveCheckInsOf(checkInIndexOf(s.checkIns), rest.habitId).some((c) => c.id === rest.checkInId)
  )
  const focusing = useTimerStore((s) => Object.keys(s.sessions).length > 0)
  const ms = rest.until - now
  useEffect(() => {
    if (!live || focusing || ms > BREAK_MS) {
      save(null)
      return
    }
    const timer = window.setTimeout(
      () => {
        if (ms <= 0) save(null)
        else setNow(Date.now())
      },
      ms > 0 ? Math.min(ms, 1000) : 2600
    )
    return () => window.clearTimeout(timer)
  }, [live, focusing, ms])
  if (!live || focusing) return null
  return (
    <div className="growth-rest growth-row motion-section">
      <span>{ms > 0 ? t.pet.breakTime(formatRemaining(ms)) : t.growth.breakOver}</span>
      <button className="pill-action" onClick={() => save(null)}>
        {ms > 0 ? t.common.skip : t.common.close}
      </button>
    </div>
  )
}
