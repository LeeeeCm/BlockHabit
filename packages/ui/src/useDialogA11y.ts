import { useEffect, useInsertionEffect, useRef, type CSSProperties, type RefObject } from 'react'

const FOCUSABLE_SELECTOR = 'a[href], button, textarea, input, select, summary, [tabindex]'

export interface DialogA11yOptions {
  open: boolean
  onClose: () => void
  initialFocusRef?: RefObject<HTMLElement | null>
  /** Pause keyboard handling while a child dialog is active. */
  enabled?: boolean
  /** Stacking layer for nested dialogs; 0 keeps the stylesheet z-index. */
  layer?: number
}

function containTabFocus(panel: HTMLDivElement, event: KeyboardEvent): void {
  const active = document.activeElement
  const focusables = Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
    (el) =>
      el.tabIndex >= 0 &&
      !el.matches(':disabled') &&
      (el.offsetWidth > 0 || el.offsetHeight > 0 || el === active)
  )
  const activeIndex = focusables.findIndex((element) => element === active)
  const lastIndex = focusables.length - 1
  const boundary = event.shiftKey ? 0 : lastIndex
  if (activeIndex >= 0 && activeIndex !== boundary) return

  const next = focusables[event.shiftKey ? lastIndex : 0] ?? panel
  event.preventDefault()
  next.focus()
}

/** While open: focus the panel, contain Tab, handle Escape, and restore the opener on close. */
export function useDialogA11y({
  open,
  onClose,
  initialFocusRef,
  enabled = true,
  layer = 0
}: DialogA11yOptions): {
  ref: RefObject<HTMLDivElement | null>
  style: CSSProperties | undefined
} {
  const ref = useRef<HTMLDivElement | null>(null)
  const openCommit = useRef<{ beforeAutoFocus: HTMLElement | null } | null>(null)
  const previousFocus = useRef<HTMLElement | null | undefined>(undefined)
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose

  useInsertionEffect(() => {
    if (!open) return
    // Capture before descendant autoFocus; unlike passive effects, this tracks actual commits.
    openCommit.current = {
      beforeAutoFocus:
        typeof document === 'undefined' ? null : (document.activeElement as HTMLElement | null)
    }
    return () => {
      openCommit.current = null
    }
  }, [open])

  useEffect(() => {
    if (!open) return
    return () => {
      // StrictMode replays passive cleanup while the dialog is still open.
      if (openCommit.current) return
      const restore = previousFocus.current
      previousFocus.current = undefined
      if (restore?.isConnected) restore.focus()
    }
  }, [open])

  useEffect(() => {
    const panel = ref.current
    if (!open || !enabled || !panel) return
    const active = document.activeElement as HTMLElement | null
    const inside = panel.contains(active)
    if (previousFocus.current === undefined) {
      const restore = inside ? (openCommit.current?.beforeAutoFocus ?? null) : active
      previousFocus.current = panel.contains(restore) ? null : restore
      // Preserve an autoFocus already applied during commit (BlockHabit C6).
      const initial = initialFocusRef?.current ?? (inside ? active : panel)
      initial?.focus()
    } else if (!inside) {
      panel.focus()
    }

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented) return
      if (event.key === 'Escape') {
        event.preventDefault()
        onCloseRef.current()
      } else if (event.key === 'Tab' && ref.current) {
        containTabFocus(ref.current, event)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, enabled, initialFocusRef])

  return { ref, style: layer ? { zIndex: layer } : undefined }
}
