import { useEffect, useRef, type JSX } from 'react'

export interface GuideTipProps {
  title: string
  body: string
  dismissLabel: string
  variant?: 'fixed' | 'inline'
  escapeScope?: 'local' | 'document'
  onDismiss: () => void
}

/** Static, dismissible guidance; inline by default and no focus grab. */
export function GuideTip({
  title,
  body,
  dismissLabel,
  variant = 'inline',
  escapeScope = 'local',
  onDismiss
}: GuideTipProps): JSX.Element {
  const noteRef = useRef<HTMLDivElement>(null)
  const onDismissRef = useRef(onDismiss)
  onDismissRef.current = onDismiss

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented) return
      if (escapeScope === 'local' && !noteRef.current?.contains(document.activeElement)) return
      if (document.querySelector('[role="dialog"][aria-modal="true"]')) return
      onDismissRef.current()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [escapeScope])

  const fixed = variant === 'fixed'
  return (
    <div
      ref={noteRef}
      role="note"
      style={{
        position: fixed ? 'fixed' : 'static',
        left: fixed ? 20 : undefined,
        bottom: fixed ? 84 : undefined,
        maxWidth: fixed ? 320 : undefined,
        zIndex: fixed ? 60 : undefined,
        margin: fixed ? 0 : '12px 0',
        display: 'flex',
        flexDirection: 'column',
        gap: 6,
        background: 'var(--surface)',
        border: '1px solid var(--line)',
        borderRadius: 'var(--r-md)',
        padding: '12px 14px',
        boxShadow: '0 2px 8px color-mix(in srgb, var(--overlay) 18%, transparent)',
        pointerEvents: 'auto'
      }}
    >
      <div style={{ fontSize: 'var(--fs-body)', fontWeight: 600, color: 'var(--ink)' }}>
        {title}
      </div>
      <div style={{ fontSize: 'var(--fs-small)', color: 'var(--ink-2)', lineHeight: 1.6 }}>
        {body}
      </div>
      <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
        <button
          type="button"
          className="btn ghost"
          onClick={onDismiss}
          style={{ padding: '3px 12px', fontSize: 'var(--fs-small)', borderRadius: 'var(--r-sm)' }}
        >
          {dismissLabel}
        </button>
      </div>
    </div>
  )
}
