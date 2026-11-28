import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import Input from '@/shared/components/ui/Input'
import Textarea from '@/shared/components/ui/Textarea'
import Select from '@/shared/components/ui/Select'
import Checkbox from '@/shared/components/ui/Checkbox'
import Radio from '@/shared/components/ui/Radio'
import Field from '@/shared/components/ui/Field'
import type { FormField } from '@/types'

/**
 * Renders a single template field by its type (text, textarea, number,
 * currency, phone, email, date, select, multiselect, radio, checkbox and
 * boolean as yes/no). Labels, options and help texts are resolved from the
 * `socioeconomic.*` i18n namespace through the `label_key` of the template.
 *
 * @author Fanny Mayorga | @date 08-10-2026
 */

export interface FieldRendererProps {
  field: FormField
  value: unknown
  error?: string
  disabled?: boolean
  onChange: (value: unknown) => void
}

function ruleNumber(field: FormField, prefix: string): number | undefined {
  const raw = field.rules?.find((rule) => rule.startsWith(`${prefix}:`))

  if (raw === undefined) {
    return undefined
  }

  const parsed = Number(raw.slice(prefix.length + 1))

  return Number.isNaN(parsed) ? undefined : parsed
}

export default function FieldRenderer({ field, value, error, disabled = false, onChange }: FieldRendererProps) {
  const { t } = useTranslation()

  const label = t(field.label_key)
  const id = `socio-field-${field.id}`
  const max = ruleNumber(field, 'max')
  const min = ruleNumber(field, 'min')

  const textValue = value === null || value === undefined ? '' : String(value)

  const control = (): ReactNode => {
    switch (field.type) {
      case 'textarea':
        return (
          <Textarea
            id={id}
            rows={3}
            value={textValue}
            disabled={disabled}
            maxLength={max}
            onChange={(event) => onChange(event.target.value)}
          />
        )

      case 'number':
      case 'currency':
        return (
          <Input
            id={id}
            type="number"
            inputMode={field.type === 'currency' ? 'decimal' : 'numeric'}
            step={field.type === 'currency' ? '0.01' : 1}
            min={min}
            max={max}
            value={textValue}
            disabled={disabled}
            onChange={(event) => onChange(event.target.value === '' ? '' : Number(event.target.value))}
          />
        )

      case 'phone':
        return (
          <Input
            id={id}
            type="tel"
            value={textValue}
            disabled={disabled}
            maxLength={max}
            onChange={(event) => onChange(event.target.value)}
          />
        )

      case 'email':
        return (
          <Input
            id={id}
            type="email"
            value={textValue}
            disabled={disabled}
            maxLength={max}
            onChange={(event) => onChange(event.target.value)}
          />
        )

      case 'date':
        return (
          <Input
            id={id}
            type="date"
            value={textValue}
            disabled={disabled}
            onChange={(event) => onChange(event.target.value)}
          />
        )

      case 'select':
        return (
          <Select
            id={id}
            value={textValue}
            disabled={disabled}
            onChange={(event) => onChange(event.target.value === '' ? '' : event.target.value)}
          >
            <option value="">{t('socioeconomic.form.required_mark_placeholder')}</option>

            {(field.options ?? []).map((option) => (
              <option key={option} value={option}>
                {t(`socioeconomic.option.${option}`, option)}
              </option>
            ))}
          </Select>
        )

      case 'multiselect': {
        const selected = Array.isArray(value) ? (value as string[]) : []

        return (
          <div className="ed-check-group" role="group" aria-labelledby={`${id}-label`}>
            {(field.options ?? []).map((option) => (
              <Checkbox
                key={option}
                checked={selected.includes(option)}
                disabled={disabled}
                label={t(`socioeconomic.option.${option}`, option)}
                onChange={() =>
                  onChange(
                    selected.includes(option)
                      ? selected.filter((item) => item !== option)
                      : [...selected, option],
                  )
                }
              />
            ))}
          </div>
        )
      }

      case 'radio': {
        const current = textValue

        return (
          <div className="ed-check-group" role="radiogroup" aria-labelledby={`${id}-label`}>
            {(field.options ?? []).map((option) => (
              <Radio
                key={option}
                name={`${id}-radio`}
                checked={current === option}
                disabled={disabled}
                label={t(`socioeconomic.option.${option}`, option)}
                onChange={() => onChange(option)}
              />
            ))}
          </div>
        )
      }

      case 'boolean': {
        const checked = value === true || value === 'true' || value === 1

        return (
          <div className="ed-check-group" role="radiogroup" aria-labelledby={`${id}-label`}>
            <Radio
              name={`${id}-bool`}
              checked={value !== undefined && value !== null && value !== '' && checked}
              disabled={disabled}
              label={t('socioeconomic.option.yes')}
              onChange={() => onChange(true)}
            />
            <Radio
              name={`${id}-bool`}
              checked={value !== undefined && value !== null && value !== '' && !checked}
              disabled={disabled}
              label={t('socioeconomic.option.no')}
              onChange={() => onChange(false)}
            />
          </div>
        )
      }

      case 'checkbox':
        return (
          <Checkbox
            id={id}
            checked={value === true || value === 'true' || value === 1}
            disabled={disabled}
            label={label}
            onChange={(event) => onChange(event.target.checked)}
          />
        )

      case 'text':
      default:
        return (
          <Input
            id={id}
            type="text"
            value={textValue}
            disabled={disabled}
            maxLength={max}
            onChange={(event) => onChange(event.target.value)}
          />
        )
    }
  }

  if (field.type === 'checkbox') {
    return (
      <div>
        {control()}

        {error !== undefined && <p className="ed-campo-error">{error}</p>}
      </div>
    )
  }

  if (field.type === 'multiselect' || field.type === 'radio' || field.type === 'boolean') {
    return (
      <div>
        <p id={`${id}-label`} className="ed-campo-etiqueta">
          {label}
          {field.is_required && <span className="ed-campo-obligatorio"> *</span>}
        </p>

        {field.help_text !== null && <p className="ed-pista">{t(field.help_text)}</p>}

        {control()}

        {error !== undefined && <p className="ed-campo-error">{error}</p>}
      </div>
    )
  }

  return (
    <Field label={label} htmlFor={id} error={error}>
      {control()}
    </Field>
  )
}
