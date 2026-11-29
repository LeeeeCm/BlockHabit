import type { CheckIn, Habit } from '../../types'
import { EchoCapsule } from '../../components/EchoCapsule'

interface Props {
  echoEntry: CheckIn | null
  echoDaysAgo: number
  habits: Habit[]
}

/** 统计页回声胶囊（无历史随笔时不渲染；共用 EchoCapsule，D-20261130-144） */
export function StatsEchoCapsule({ echoEntry, echoDaysAgo, habits }: Props) {
  if (!echoEntry) return null
  return (
    <EchoCapsule
      note={echoEntry.note}
      daysAgo={echoDaysAgo}
      habitName={habits.find((h) => h.id === echoEntry.habitId)?.name || '—'}
    />
  )
}
