import { useId, type JSX, type ReactNode, type RefObject } from 'react'
import { createPortal } from 'react-dom'
import { IconButton } from './Button.js'
import { IconClose } from './Icons.js'
import { useDialogA11y } from './useDialogA11y.js'

export interface DialogProps {
  open: boolean
  title: ReactNode
  closeLabel: string
  onClose: () => void
  children: ReactNode
  footer?: ReactNode
  initialFocusRef?: RefObject<HTMLElement | null>
  /** The portal target must be within the same UiTheme (it may be the scope element). */
  portalContainer?: HTMLElement | null
  closeOnBackdrop?: boolean
  /** Leave only the topmost dialog in charge of focus and Escape. */
  focusEnabled?: boolean
  /** Stacking layer for nested dialogs; omit to use the stylesheet z-index. */
  layer?: number
}

export function Dialog({
  open,
  title,
  closeLabel,
  onClose,
  children,
  footer,
  initialFocusRef,
  portalContainer,
  closeOnBackdrop = true,
  focusEnabled = true,
  layer
}: DialogProps): JSX.Element | null {
  const titleId = useId()
  const { ref, style } = useDialogA11y({
    open,
    onClose,
    initialFocusRef,
    enabled: focusEnabled,
    layer
  })
  if (!open) return null

  const content = (
    <div
      className="overlay"
      style={style}
      onMouseDown={(event) => {
        if (closeOnBackdrop && event.target === event.currentTarget) onClose()
      }}
    >
      <div
        ref={ref}
        className="dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
      >
        <div className="dialog-header">
          <h3 id={titleId}>{title}</h3>
          <IconButton aria-label={closeLabel} onClick={onClose}>
            <IconClose size={18} />
          </IconButton>
        </div>
        <div className="dialog-body">{children}</div>
        {footer != null && <div className="dialog-footer">{footer}</div>}
      </div>
    </div>
  )
  return portalContainer ? createPortal(content, portalContainer) : content
}
