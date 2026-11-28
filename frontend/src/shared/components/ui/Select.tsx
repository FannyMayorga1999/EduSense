import type { SelectHTMLAttributes } from 'react'
import { useFormField } from './formFieldContext'

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {}

export default function Select({ className = '', children, ...props }: SelectProps) {
  const field = useFormField()

  return (
    <select
      id={props.id ?? field.id}
      required={props.required ?? field.required}
      aria-invalid={props['aria-invalid'] ?? (field.invalid || undefined)}
      aria-describedby={props['aria-describedby'] ?? field.describedBy}
      className={`ed-select ${className}`}
      {...props}
    >
      {children}
    </select>
  )
}
