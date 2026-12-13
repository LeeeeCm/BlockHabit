import { useEffect, useRef, useState, type JSX, type ReactNode } from 'react'
import { useReducedMotion } from './useReducedMotion.js'

/** Matches --dur-md (220ms) with a small fallback allowance for missing transitionend. */
const COLLAPSE_FALLBACK_MS = 240

export interface CollapseProps {
  open: boolean
  children: ReactNode
  className?: string
  /** Extra class on the inner content layer (for example collapse-group spacing). */
  contentClassName?: string
}

/**
 * Height/opacity disclosure transition. Closed content stays unmounted; while closing it
 * remains mounted until the 0fr transition has time to finish, then unmounts.
 */
export function Collapse({
  open,
  children,
  className,
  contentClassName
}: CollapseProps): JSX.Element | null {
  const reducedMotion = useReducedMotion()
  const [rendered, setRendered] = useState(open)
  const [expanded, setExpanded] = useState(open)
  const timerRef = useRef<number | null>(null)
  const frameRef = useRef<number | null>(null)

  useEffect(() => {
    const clearTimer = () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current)
        timerRef.current = null
      }
    }
    const clearFrame = () => {
      if (frameRef.current !== null) {
        cancelAnimationFrame(frameRef.current)
        frameRef.current = null
      }
    }

    if (open) {
      clearTimer()
      setRendered(true)
      if (reducedMotion) {
        clearFrame()
        setExpanded(true)
        return
      }
      if (expanded) return
      clearFrame()
      frameRef.current = requestAnimationFrame(() => {
        frameRef.current = null
        setExpanded(true)
      })
      return () => clearFrame()
    }

    clearFrame()
    setExpanded(false)
    if (!rendered) return
    if (reducedMotion) {
      setRendered(false)
      return
    }
    timerRef.current = window.setTimeout(() => {
      timerRef.current = null
      setRendered(false)
    }, COLLAPSE_FALLBACK_MS)
    return () => clearTimer()
  }, [open, rendered, expanded, reducedMotion])

  if (!rendered) return null

  return (
    <div
      className={className ? `collapse ${className}` : 'collapse'}
      data-open={expanded ? 'true' : 'false'}
      aria-hidden={!open}
      inert={!open}
    >
      <div className={contentClassName ? `collapse-inner ${contentClassName}` : 'collapse-inner'}>
        {children}
      </div>
    </div>
  )
}
