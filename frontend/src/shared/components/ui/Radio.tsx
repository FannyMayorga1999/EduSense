import { forwardRef } from 'react'
import type { InputHTMLAttributes, ReactNode } from 'react'
import { useFormField } from './formFieldContext'

interface RadioProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: ReactNode
}

const Radio = forwardRef<HTMLInputElement, RadioProps>(function Radio(
  { className = '', label, ...props },
  ref,
) {
  const field = useFormField()
  const input = (
    <input
      ref={ref}
      type="radio"
      id={props.id ?? field.id}
      required={props.required ?? field.required}
      aria-invalid={props['aria-invalid'] ?? (field.invalid || undefined)}
      aria-describedby={props['aria-describedby'] ?? field.describedBy}
      className={`ed-radio ${className}`}
      {...props}
    />
  )

  if (label === undefined) return input

  return (
    <label className="ed-check">
      {input}
      <span className="ed-check__texto">{label}</span>
    </label>
  )
})

export default Radio
