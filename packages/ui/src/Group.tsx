import { useState, type JSX, type ReactNode } from 'react'
import { Collapse } from './Collapse.js'

export interface GroupProps {
  title: string
  children: ReactNode
  collapsible?: boolean
  defaultOpen?: boolean
}

/** A section with optional local, keyboard-operable disclosure. */
export function Group({
  title,
  children,
  collapsible = false,
  defaultOpen = true
}: GroupProps): JSX.Element {
  const [open, setOpen] = useState(defaultOpen)
  return (
    <div className="apple-group">
      <div
        className="apple-group-title"
        role={collapsible ? 'button' : undefined}
        tabIndex={collapsible ? 0 : undefined}
        aria-expanded={collapsible ? open : undefined}
        onClick={collapsible ? () => setOpen((value) => !value) : undefined}
        onKeyDown={
          collapsible
            ? (event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault()
                  setOpen((value) => !value)
                }
              }
            : undefined
        }
        style={
          collapsible
            ? {
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                cursor: 'pointer',
                userSelect: 'none'
              }
            : undefined
        }
      >
        <span>{title}</span>
        {collapsible && (
          <span
            aria-hidden="true"
            style={{
              display: 'inline-flex',
              color: 'var(--ink-2)',
              transition: 'transform var(--dur-xs) var(--ease-default)',
              transform: open ? 'rotate(90deg)' : 'none'
            }}
          >
            ›
          </span>
        )}
      </div>
      {collapsible ? (
        <Collapse open={open} contentClassName="collapse-group">
          {children}
        </Collapse>
      ) : (
        children
      )}
    </div>
  )
}
