import type { ComponentPropsWithRef, JSX, ReactNode } from 'react'

export type CardProps = ComponentPropsWithRef<'div'>

export interface FieldProps extends ComponentPropsWithRef<'div'> {
  label: ReactNode
  htmlFor: string
}

export type InputProps = ComponentPropsWithRef<'input'>
export type TextareaProps = ComponentPropsWithRef<'textarea'>

function withClass(base: string, className?: string): string {
  return className ? `${base} ${className}` : base
}

export function Card({ className, ...props }: CardProps): JSX.Element {
  return <div {...props} className={withClass('card', className)} />
}

export function Field({ label, htmlFor, className, children, ...props }: FieldProps): JSX.Element {
  return (
    <div {...props} className={withClass('field', className)}>
      <label htmlFor={htmlFor}>{label}</label>
      {children}
    </div>
  )
}

export function Input({ type = 'text', className, ...props }: InputProps): JSX.Element {
  return <input {...props} type={type} className={withClass('bh-ui-input', className)} />
}

export function Textarea({ className, ...props }: TextareaProps): JSX.Element {
  return <textarea {...props} className={withClass('bh-ui-textarea', className)} />
}
