import type { JSX } from 'react'
import type { SelectOption } from './SelectMenu.js'

export interface SegmentedControlProps {
  ariaLabel: string
  options: readonly SelectOption[]
  value: string
  onChange: (value: string) => void
  disabled?: boolean
  className?: string
}

export function SegmentedControl({
  ariaLabel,
  options,
  value,
  onChange,
  disabled,
  className
}: SegmentedControlProps): JSX.Element {
  return (
    <div className={className ? `seg ${className}` : 'seg'} role="group" aria-label={ariaLabel}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          className={value === option.value ? 'active' : undefined}
          aria-pressed={value === option.value}
          disabled={disabled}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}
