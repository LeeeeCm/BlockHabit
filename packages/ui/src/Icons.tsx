import type { CSSProperties, JSX, ReactNode } from 'react'

export interface IconProps {
  size?: number
  style?: CSSProperties
}

/** 24-unit grid, rounded line caps. Icons are decorative; name the surrounding control. */
export function Svg({
  size = 24,
  style,
  strokeWidth = 1.9,
  children
}: IconProps & {
  children: ReactNode
  strokeWidth?: number
}): JSX.Element {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      style={style}
      aria-hidden
    >
      {children}
    </svg>
  )
}

export function IconSettings(props: IconProps): JSX.Element {
  return (
    <Svg {...props}>
      <path d="M5 7.5h14M5 12h14M5 16.5h14" />
      <circle cx="9.5" cy="7.5" r="2.1" fill="var(--bg)" />
      <circle cx="15" cy="12" r="2.1" fill="var(--bg)" />
      <circle cx="8.5" cy="16.5" r="2.1" fill="var(--bg)" />
    </Svg>
  )
}

export function IconCheck(props: IconProps): JSX.Element {
  return (
    <Svg {...props}>
      <path d="M5.5 12.5l4.2 4.2L18.5 7.5" />
    </Svg>
  )
}

export function IconEdit(props: IconProps): JSX.Element {
  return (
    <Svg {...props}>
      <path d="M15.5 5.5l3 3L8 19l-4 1 1-4L15.5 5.5z" />
      <path d="M13.8 7.2l3 3" />
    </Svg>
  )
}

export function IconTrash(props: IconProps): JSX.Element {
  return (
    <Svg {...props}>
      <path d="M5 7h14" />
      <path d="M9.5 7V5.5a1.5 1.5 0 011.5-1.5h2a1.5 1.5 0 011.5 1.5V7" />
      <path d="M7 7l1 12a1.5 1.5 0 001.5 1.5h5A1.5 1.5 0 0016 19l1-12" />
      <path d="M10.5 11v5M13.5 11v5" />
    </Svg>
  )
}

export function IconArchive(props: IconProps): JSX.Element {
  return (
    <Svg {...props}>
      <path d="M4.5 7.5h15v10a2 2 0 01-2 2h-11a2 2 0 01-2-2v-10z" />
      <path d="M3.5 4.5h17v3h-17z" />
      <path d="M9.5 11h5" />
    </Svg>
  )
}

export function IconMore(props: IconProps): JSX.Element {
  return (
    <Svg {...props}>
      <circle cx="5.5" cy="12" r="1.3" fill="currentColor" stroke="none" />
      <circle cx="12" cy="12" r="1.3" fill="currentColor" stroke="none" />
      <circle cx="18.5" cy="12" r="1.3" fill="currentColor" stroke="none" />
    </Svg>
  )
}

export function IconNote(props: IconProps): JSX.Element {
  return (
    <Svg {...props}>
      <rect x="5" y="4.5" width="14" height="15" rx="3.2" />
      <path d="M8.5 9h7M8.5 12.5h7M8.5 16h4.5" />
    </Svg>
  )
}

export function IconPin({
  pinned = false,
  ...props
}: IconProps & { pinned?: boolean }): JSX.Element {
  return (
    <Svg {...props}>
      <path d="M12 15.5v5" />
      <path
        d="M7 6.5h10M9.5 6.5V4a1 1 0 011-1h3a1 1 0 011 1v2.5M7.5 6.5l1 6.5h7l1-6.5"
        fill={pinned ? 'currentColor' : 'none'}
      />
      <path d="M6 13h12" />
    </Svg>
  )
}

export function IconStar({
  filled = false,
  ...props
}: IconProps & { filled?: boolean }): JSX.Element {
  return (
    <Svg {...props}>
      <path
        d="M12 2.5l2.8 6.2 6.8.8-5 4.6 1.4 6.7L12 17.4l-6 3.4 1.4-6.7-5-4.6 6.8-.8L12 2.5z"
        fill={filled ? 'currentColor' : 'none'}
        stroke="currentColor"
        strokeLinejoin="round"
      />
    </Svg>
  )
}

export function IconPlus(props: IconProps): JSX.Element {
  return (
    <Svg {...props}>
      <path d="M12 5.5v13M5.5 12h13" />
    </Svg>
  )
}

export function IconClose(props: IconProps): JSX.Element {
  return (
    <Svg {...props}>
      <path d="M6 6l12 12M18 6L6 18" />
    </Svg>
  )
}
