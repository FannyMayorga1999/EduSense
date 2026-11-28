import { forwardRef } from 'react'
import type { InputHTMLAttributes } from 'react'
import { useFormField } from './formFieldContext'

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {}

const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { className = '', ...props },
  ref,
) {
  const field = useFormField()

  return (
    <input
      ref={ref}
      id={props.id ?? field.id}
      required={props.required ?? field.required}
      aria-invalid={props['aria-invalid'] ?? (field.invalid || undefined)}
      aria-describedby={props['aria-describedby'] ?? field.describedBy}
      className={`ed-input ${className}`}
      {...props}
    />
  )
})

export default Input
