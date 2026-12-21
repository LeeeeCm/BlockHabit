import type { ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { useDialogA11y } from './useDialogA11y'
import { IconClose } from './Icons'
import { useI18n } from '../i18n'
import './growth.css'

export function GrowthDialog({
  title,
  onClose,
  children,
  footer
}: {
  title: string
  onClose: () => void
  children: ReactNode
  footer?: ReactNode
}) {
  const { t } = useI18n()
  const { ref } = useDialogA11y({ open: true, onClose })
  return createPortal(
    <div
      ref={ref}
      role="dialog"
      tabIndex={-1}
      aria-modal="true"
      aria-label={title}
      className="overlay"
      style={{ zIndex: 115 }}
      onClick={(e) => {
        e.stopPropagation()
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="dialog growth-dialog">
        <div className="dialog-header">
          <h3>{title}</h3>
          <button className="icon-btn" aria-label={t.common.close} onClick={onClose}>
            <IconClose size={18} />
          </button>
        </div>
        <div className="dialog-body">{children}</div>
        {footer && <div className="dialog-footer">{footer}</div>}
      </div>
    </div>,
    document.body
  )
}
