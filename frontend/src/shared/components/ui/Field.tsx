import { Children, useId } from 'react'
import type { ReactNode } from 'react'
import { HelpCircle } from 'lucide-react'
import { FormFieldContext } from './formFieldContext'

interface FieldProps {
  label: string
  htmlFor?: string
  error?: string | null
  hint?: string
  help?: string
  required?: boolean
  children: ReactNode
}

function HelpTip({ text, label }: { text: string; label: string }) {
  return (
    <span className="ed-field__help">
      <button
        type="button"
        aria-label={`${label}: ${text}`}
        className="ed-field__help-btn"
      >
        <HelpCircle className="h-3.5 w-3.5" />
      </button>
      <span className="ed-field__tooltip" role="tooltip">
        {text}
      </span>
    </span>
  )
}

export default function Field({
  label,
  htmlFor,
  error,
  hint,
  help,
  required = false,
  children,
}: FieldProps) {
  const generatedId = useId().replace(/:/g, '')
  const controlId = htmlFor ?? generatedId
  const labelId = `${controlId}-label`
  const hintId = `${controlId}-hint`
  const errorId = `${controlId}-error`
  const grouped = Children.count(children) > 1
  const describedBy = [hint !== undefined ? hintId : null, error ? errorId : null]
    .filter((value): value is string => value !== null)
    .join(' ')

  return (
    <div className="ed-field">
      <div className="ed-field__head">
        <label
          id={labelId}
          htmlFor={grouped ? undefined : controlId}
          className="ed-field__label"
        >
          {label}
          {required && (
            <span className="ed-field__required" aria-hidden="true">
              *
            </span>
          )}
        </label>
        {help !== undefined && <HelpTip text={help} label={label} />}
      </div>

      <FormFieldContext.Provider
        value={{
          id: grouped ? undefined : controlId,
          describedBy: describedBy !== '' ? describedBy : undefined,
          invalid: error !== undefined && error !== null,
          required,
        }}
      >
        <div
          className="ed-field__control"
          role={grouped ? 'group' : undefined}
          aria-labelledby={grouped ? labelId : undefined}
          aria-describedby={grouped && describedBy !== '' ? describedBy : undefined}
        >
          {children}
        </div>
      </FormFieldContext.Provider>

      {hint !== undefined && (
        <p id={hintId} className="ed-field__ayuda">
          {hint}
        </p>
      )}
      {error !== undefined && error !== null && (
        <p id={errorId} className="ed-field__error">
          {error}
        </p>
      )}
    </div>
  )
}
