import type { CSSProperties } from 'react'
import { useI18n } from '../i18n'
import { IconEcho } from './Icons'

interface Props {
  note?: string
  daysAgo: number
  habitName: string
  style?: CSSProperties
}

/** 「回声」胶囊（Today / Stats 共用，D-20261130-144） */
export function EchoCapsule({ note, daysAgo, habitName, style }: Props) {
  const { t } = useI18n()
  return (
    <div className="echo-capsule-bar" style={{ marginTop: 14, ...style }}>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 6,
          fontSize: 'var(--fs-caption)',
          color: 'var(--accent)',
          fontWeight: 700
        }}
      >
        <IconEcho size={14} style={{ color: 'var(--accent)', flexShrink: 0 }} />
        <span>
          {t.reflections.echoTitle} · {t.reflections.echoDaysAgo(daysAgo)}
        </span>
      </div>
      <div
        style={{
          fontSize: 'var(--fs-body)',
          color: 'var(--ink)',
          fontStyle: 'italic',
          marginTop: 2,
          lineHeight: 1.5
        }}
      >
        “{note}”
      </div>
      <div style={{ fontSize: 'var(--fs-caption)', color: 'var(--ink-2)', marginTop: 2 }}>
        {t.reflections.echoFromHabit(habitName)}
      </div>
    </div>
  )
}
