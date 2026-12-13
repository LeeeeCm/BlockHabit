interface Props {
  counterVal: number
  targetVal: number
  counterRatio: number
  done: boolean
  stepVal: number
  unit?: string
  isMobile: boolean
  onStepDown: (e: React.MouseEvent) => void
  onStepUp: (e: React.MouseEvent) => void
  onStopCardClick: (e: React.MouseEvent) => void
}

/**
 * 计数习惯区块（D-20261213-002）：数值与步进按钮同一行（数值左、按钮右），
 * 进度条在下方 6px 高不变。百分比不再叠字 —— 进度条本身已表达比例。
 */
export function HabitCounterSection({
  counterVal,
  targetVal,
  counterRatio,
  done,
  stepVal,
  unit,
  isMobile,
  onStepDown,
  onStepUp,
  onStopCardClick
}: Props) {
  return (
    <div style={{ marginTop: 8 }} onClick={onStopCardClick}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        <span
          style={{
            flex: 1,
            minWidth: 0,
            fontSize: 'var(--fs-small)',
            fontWeight: 600,
            color: done ? 'var(--progress-green)' : 'var(--ink)'
          }}
        >
          {counterVal} / {targetVal} {unit ?? ''}
        </span>
        {!done && (
          <>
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
          </>
        )}
      </div>
      <div className="counter-track">
        <div
          className={`counter-fill${done ? ' done' : ''}`}
          style={{ width: `${Math.round(counterRatio * 100)}%` }}
        />
      </div>
    </div>
  )
}
