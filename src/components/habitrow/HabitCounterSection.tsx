interface Props {
  counterVal: number
  targetVal: number
  counterRatio: number
  stepVal: number
  unit?: string
  isMobile: boolean
  onStepDown: (e: React.MouseEvent) => void
  onStepUp: (e: React.MouseEvent) => void
  onStopCardClick: (e: React.MouseEvent) => void
}

export function HabitCounterSection({
  counterVal,
  targetVal,
  counterRatio,
  stepVal,
  unit,
  isMobile,
  onStepDown,
  onStepUp,
  onStopCardClick
}: Props) {
  return (
    <div className="habit-counter" onClick={onStopCardClick}>
      <div className="habit-counter-value">
        {counterVal} / {targetVal} {unit ?? ''}
        <div className="counter-track">
          <div className="counter-fill" style={{ width: `${Math.round(counterRatio * 100)}%` }} />
        </div>
      </div>
      <button
        className="pill-action"
        disabled={counterVal <= 0}
        onClick={onStepDown}
        title={`-${stepVal} ${unit ?? ''}`}
        aria-label={`-${stepVal} ${unit ?? ''}`}
        style={{
          ...(isMobile ? { minWidth: 44, minHeight: 44, padding: '10px 14px' } : {}),
          opacity: counterVal <= 0 ? 0.4 : 1,
          cursor: counterVal <= 0 ? 'not-allowed' : 'pointer'
        }}
      >
        -{stepVal} {unit ?? ''}
      </button>
      <button
        className="pill-action success"
        onClick={onStepUp}
        title={`+${stepVal} ${unit ?? ''}`}
        aria-label={`+${stepVal} ${unit ?? ''}`}
        style={isMobile ? { minWidth: 44, minHeight: 44, padding: '10px 14px' } : undefined}
      >
        +{stepVal} {unit ?? ''}
      </button>
    </div>
  )
}
