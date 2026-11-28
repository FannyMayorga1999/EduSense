import { useTranslation } from 'react-i18next'
import { Plus, Trash2 } from 'lucide-react'
import Button from '@/shared/components/ui/Button'
import FieldRenderer from '@/features/psychopedagogic/features/socioeconomic/components/FieldRenderer'
import type { FormSection } from '@/types'

/**
 * Renders the entries of a repeatable section: one card per entry with its
 * fields, an entry counter and add/remove controls (respecting the
 * `max_repeats` of the template). Each entry saves its own group index.
 *
 * @author Fanny Mayorga | @date 08-10-2026
 */

export interface RepeatableGroupProps {
  section: FormSection
  entries: Array<Record<string, unknown>>
  errors: Record<number, Record<string, string>>
  disabled?: boolean
  onChangeEntry: (index: number, values: Record<string, unknown>) => void
  onAddEntry: () => void
  onRemoveEntry: (index: number) => void
  onSaveEntry: (index: number) => void
  savingIndex: number | null
}

export default function RepeatableGroup({
  section,
  entries,
  errors,
  disabled = false,
  onChangeEntry,
  onAddEntry,
  onRemoveEntry,
  onSaveEntry,
  savingIndex,
}: RepeatableGroupProps) {
  const { t } = useTranslation()

  const canAdd = section.max_repeats === null || entries.length < section.max_repeats

  return (
    <div className="ed-grupo-repetible">
      {entries.map((entry, index) => {
        const entryErrors = errors[index] ?? {}

        return (
          <article key={index} className="ed-entrada-repetible">
            <header className="ed-entrada-repetible__cabecera">
              <h4 className="ed-entrada-repetible__titulo">{t('socioeconomic.form.entry', { index: index + 1 })}</h4>

              <div className="ed-entrada-repetible__acciones">
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  loading={savingIndex === index}
                  disabled={disabled || savingIndex !== null}
                  onClick={() => onSaveEntry(index)}
                >
                  {savingIndex === index ? t('socioeconomic.form.saving') : t('socioeconomic.form.save_entry')}
                </Button>

                <button
                  type="button"
                  className="ed-item-accion ed-item-accion--peligro"
                  title={t('socioeconomic.form.remove_entry')}
                  aria-label={t('socioeconomic.form.remove_entry')}
                  disabled={disabled}
                  onClick={() => onRemoveEntry(index)}
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </header>

            <div className="ed-malla">
              {section.fields
                .slice()
                .sort((a, b) => a.sort_order - b.sort_order)
                .map((field) => (
                  <FieldRenderer
                    key={field.id}
                    field={field}
                    value={entry[field.key]}
                    error={entryErrors[field.key]}
                    disabled={disabled}
                    onChange={(value) => onChangeEntry(index, { ...entry, [field.key]: value })}
                  />
                ))}
            </div>
          </article>
        )
      })}

      {canAdd && (
        <Button type="button" variant="ghost" size="sm" disabled={disabled} onClick={onAddEntry}>
          <Plus className="h-4 w-4" />
          {t('socioeconomic.form.add_entry')}
        </Button>
      )}
    </div>
  )
}
