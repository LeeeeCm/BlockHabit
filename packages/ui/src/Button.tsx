import type { ComponentPropsWithRef, JSX } from 'react'

export type ButtonProps = ComponentPropsWithRef<'button'> & {
  variant?: 'default' | 'primary' | 'ghost'
}

export type IconButtonProps = ComponentPropsWithRef<'button'> & {
  'aria-label': string
}

export function Button({
  type = 'button',
  variant = 'default',
  className,
  ...props
}: ButtonProps): JSX.Element {
  const classes = ['btn', variant !== 'default' && variant, className].filter(Boolean).join(' ')
  return <button {...props} type={type} className={classes} />
}

export function IconButton({ type = 'button', className, ...props }: IconButtonProps): JSX.Element {
  return (
    <button {...props} type={type} className={className ? `icon-btn ${className}` : 'icon-btn'} />
  )
}
