import type { JSX, ReactNode } from 'react'

export interface ToastProps {
  children: ReactNode
  className?: string
}

/** Keep this component mounted so its live region exists before the message changes. */
export function Toast({ children, className }: ToastProps): JSX.Element {
  const hasMessage =
    children != null &&
    typeof children !== 'boolean' &&
    (typeof children !== 'string' || children.trim().length > 0)

  return (
    <div role="status" aria-live="polite" aria-atomic="true">
      {hasMessage && <div className={className ? `toast ${className}` : 'toast'}>{children}</div>}
    </div>
  )
}
