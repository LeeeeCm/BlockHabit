import {
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type JSX,
  type KeyboardEvent
} from 'react'

export interface SelectOption {
  value: string
  label: string
}

export interface SelectMenuProps {
  value: string
  options: readonly SelectOption[]
  onChange: (value: string) => void
  ariaLabel: string
  placeholder?: string
  disabled?: boolean
  /** Use inline inside a scrollable panel to keep options in its content flow. */
  listLayout?: 'floating' | 'inline'
  style?: CSSProperties
  className?: string
}

function scrollHighlightedOption(list: HTMLDivElement, index: number): void {
  const option = list.children.item(index)
  if (!option) return
  const viewport = list.getBoundingClientRect()
  const row = option.getBoundingClientRect()
  if (row.top < viewport.top) list.scrollTop += row.top - viewport.top
  else if (row.bottom > viewport.bottom) list.scrollTop += row.bottom - viewport.bottom
}

/**
 * A select trigger and its list share one continuous rounded outline.
 * The panel grows downward with the shared select-menu grid transition;
 * Tab closes without committing so native focus movement remains intact.
 */
export function SelectMenu({
  value,
  options,
  onChange,
  ariaLabel,
  placeholder,
  disabled = false,
  listLayout = 'floating',
  style,
  className
}: SelectMenuProps): JSX.Element {
  const inlineList = listLayout === 'inline'
  const id = useId()
  const rootRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const [requestedOpen, setOpen] = useState(false)
  const open = requestedOpen && !disabled
  const [expanded, setExpanded] = useState(false)
  const selectedIndex = options.findIndex((opt) => opt.value === value)
  const [activeIndex, setActiveIndex] = useState(selectedIndex >= 0 ? selectedIndex : 0)

  useEffect(() => {
    if (disabled) setOpen(false)
  }, [disabled])

  useEffect(() => {
    if (!open) {
      setExpanded(false)
      return
    }
    const frame = requestAnimationFrame(() => setExpanded(true))
    return () => cancelAnimationFrame(frame)
  }, [open])

  useEffect(() => {
    if (!open) return
    setActiveIndex(selectedIndex >= 0 ? selectedIndex : 0)
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', onPointerDown)
    return () => document.removeEventListener('pointerdown', onPointerDown)
  }, [open, selectedIndex, options.length])

  useEffect(() => {
    if (open && listRef.current) scrollHighlightedOption(listRef.current, activeIndex)
  }, [open, activeIndex, options.length])

  function choose(index: number) {
    const option = options[index]
    if (!option) return
    onChange(option.value)
    setOpen(false)
    triggerRef.current?.focus()
  }

  function onKeyDown(event: KeyboardEvent) {
    if (disabled) return
    if (!open) {
      if (
        event.key === 'ArrowDown' ||
        event.key === 'ArrowUp' ||
        event.key === 'Enter' ||
        event.key === ' '
      ) {
        event.preventDefault()
        setOpen(true)
      }
      return
    }
    if (event.key === 'Tab') {
      setOpen(false)
    } else if (event.key === 'Escape') {
      event.preventDefault()
      setOpen(false)
      triggerRef.current?.focus()
    } else if (event.key === 'ArrowDown') {
      event.preventDefault()
      setActiveIndex((prev) => Math.min(options.length - 1, prev + 1))
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setActiveIndex((prev) => Math.max(0, prev - 1))
    } else if (event.key === 'Home') {
      event.preventDefault()
      setActiveIndex(0)
    } else if (event.key === 'End') {
      event.preventDefault()
      setActiveIndex(options.length - 1)
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      choose(activeIndex)
    }
  }

  const selected = options.find((opt) => opt.value === value)

  return (
    <div
      ref={rootRef}
      className={className}
      style={{
        position: 'relative',
        display: 'inline-flex',
        flexDirection: inlineList ? 'column' : undefined,
        minWidth: 0,
        ...style
      }}
      onKeyDown={onKeyDown}
      onBlur={(event) => {
        if (open && !event.currentTarget.contains(event.relatedTarget)) setOpen(false)
      }}
    >
      <button
        ref={triggerRef}
        type="button"
        className="bh-ui-select-button"
        disabled={disabled}
        role="combobox"
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? `${id}-listbox` : undefined}
        aria-activedescendant={
          open && options[activeIndex] ? `${id}-option-${activeIndex}` : undefined
        }
        onClick={() => setOpen((prev) => !prev)}
        style={{
          width: '100%',
          minWidth: 0,
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 8,
          padding: '5px 8px',
          fontSize: 'var(--fs-small)',
          borderRadius: open ? 'var(--r-sm) var(--r-sm) 0 0' : 'var(--r-sm)',
          borderTop: '1px solid var(--line)',
          borderRight: '1px solid var(--line)',
          borderBottomWidth: open ? 0 : 1,
          borderBottomStyle: 'solid',
          borderBottomColor: 'var(--line)',
          borderLeft: '1px solid var(--line)',
          background: 'var(--surface)',
          color: 'var(--ink)',
          transition:
            'border-radius var(--dur-xs) var(--ease-default), border-color var(--dur-xs) var(--ease-default)'
        }}
      >
        <span
          style={{
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap'
          }}
        >
          {selected?.label ?? placeholder ?? ''}
        </span>
        <svg
          aria-hidden="true"
          width="10"
          height="10"
          viewBox="0 0 16 16"
          style={{
            flexShrink: 0,
            transform: open ? 'rotate(180deg)' : undefined,
            transition: 'transform var(--dur-xs) var(--ease-out)'
          }}
        >
          <path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.5" />
        </svg>
      </button>

      {open && (
        <div
          className={`select-menu-panel${expanded ? ' is-open' : ''}`}
          style={
            inlineList
              ? { position: 'static' }
              : { position: 'absolute', left: 0, right: 0, top: '100%', zIndex: 30 }
          }
        >
          <div className="select-menu-clip">
            <div
              ref={listRef}
              id={`${id}-listbox`}
              role="listbox"
              tabIndex={-1}
              aria-label={ariaLabel}
              style={{
                marginTop: 0,
                maxHeight: 240,
                overflowY: 'auto',
                padding: 4,
                background: 'var(--surface)',
                border: '1px solid var(--line)',
                borderTop: 'none',
                borderRadius: '0 0 var(--r-sm) var(--r-sm)'
              }}
            >
              {options.map((option, index) => {
                const isSelected = option.value === value
                const isActive = index === activeIndex
                return (
                  <button
                    key={option.value}
                    id={`${id}-option-${index}`}
                    type="button"
                    className="bh-ui-select-button"
                    role="option"
                    tabIndex={-1}
                    aria-selected={isSelected}
                    onMouseEnter={() => setActiveIndex(index)}
                    onClick={() => choose(index)}
                    style={{
                      width: '100%',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 8,
                      padding: '6px 8px',
                      border: 'none',
                      borderRadius: 6,
                      textAlign: 'left',
                      fontSize: 'var(--fs-small)',
                      color: 'var(--ink)',
                      background: isActive
                        ? 'color-mix(in srgb, var(--ink) 6%, transparent)'
                        : 'transparent'
                    }}
                  >
                    <span
                      style={{
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap'
                      }}
                    >
                      {option.label}
                    </span>
                    {isSelected && (
                      <svg aria-hidden="true" width="12" height="12" viewBox="0 0 16 16">
                        <path
                          d="M3 8.5l3 3 7-7"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.6"
                        />
                      </svg>
                    )}
                  </button>
                )
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
