import { forwardRef } from 'react'
import type { TextareaHTMLAttributes } from 'react'
import { useFormField } from './formFieldContext'

interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {}

const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  { className = '', rows = 4, ...props },
  ref,
) {
  const field = useFormField()

  return (
    <textarea
      ref={ref}
      rows={rows}
      id={props.id ?? field.id}
      required={props.required ?? field.required}
      aria-invalid={props['aria-invalid'] ?? (field.invalid || undefined)}
      aria-describedby={props['aria-describedby'] ?? field.describedBy}
      className={`ed-textarea ${className}`}
      {...props}
    />
  )
})

export default Textarea
