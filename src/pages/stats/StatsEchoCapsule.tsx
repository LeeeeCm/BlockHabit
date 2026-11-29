import type { CheckIn, Habit } from '../../types'
import type { TranslationSchema } from '../../i18n/types'
import { EchoCapsule } from '../../components/EchoCapsule'

interface Props {
  t: TranslationSchema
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
