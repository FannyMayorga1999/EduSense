import { forwardRef } from 'react'
import type { InputHTMLAttributes, ReactNode } from 'react'
import { useFormField } from './formFieldContext'

interface CheckboxProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: ReactNode
  variant?: 'check' | 'toggle'
  labelFirst?: boolean
}

const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(function Checkbox(
  { className = '', label, variant = 'check', labelFirst = false, ...props },
  ref,
) {
  const field = useFormField()
  const input = (
    <input
      ref={ref}
      type="checkbox"
      id={props.id ?? field.id}
      required={props.required ?? field.required}
      aria-invalid={props['aria-invalid'] ?? (field.invalid || undefined)}
      aria-describedby={props['aria-describedby'] ?? field.describedBy}
      className={`ed-checkbox ${className}`.trim()}
      {...props}
    />
  )

  if (label === undefined) return input

  const labelNode = <span className={variant === 'toggle' ? 'ed-toggle__texto' : 'ed-check__texto'}>{label}</span>

  if (variant === 'toggle') {
    return (
      <label className={`ed-toggle${labelFirst ? ' ed-toggle--entre' : ''}`}>
        {labelFirst && labelNode}
        {input}
        {!labelFirst && labelNode}
      </label>
    )
  }

  return (
    <label className="ed-check">
      {input}
      {labelNode}
    </label>
  )
})

export default Checkbox
