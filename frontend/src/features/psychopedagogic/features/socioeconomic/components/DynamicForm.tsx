import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Save } from 'lucide-react'
import Button from '@/shared/components/ui/Button'
import SectionCard from '@/features/psychopedagogic/features/socioeconomic/components/SectionCard'
import RepeatableGroup from '@/features/psychopedagogic/features/socioeconomic/components/RepeatableGroup'
import FieldRenderer from '@/features/psychopedagogic/features/socioeconomic/components/FieldRenderer'
import { useAlert } from '@/shared/components/ui/alertContext'
import type { FormAnswersGroup, FormField, FormSection, FormTemplate } from '@/types'

/**
 * Dynamic renderer of the socioeconomic template: maps every section of
 * `GET /socioeconomic/form-template` to a `SectionCard` (repeatable ones to
 * a `RepeatableGroup`), keeps the draft entries in memory, validates the
 * required fields client-side and persists each entry through the
 * `onSaveSection` callback (PUT .../forms/{form}/answers per group index).
 *
 * Mount it with a `key` that changes on every full reload (open, submit)
 * so the local draft always adopts the latest server answers.
 *
 * @author Fanny Mayorga | @date 08-10-2026
 */

export interface DynamicFormProps {
  template: FormTemplate
  answers: FormAnswersGroup[]
  disabled?: boolean
  onSaveSection: (
    sectionId: number,
    groupIndex: number,
    answers: Record<string, unknown>,
  ) => Promise<Record<string, string> | null>
}

interface SectionState {
  entries: Array<Record<string, unknown>>
  savedIndexes: number[]
}

/** Values that count as "no answer yet" for the client-side required check. */
function isEmpty(value: unknown): boolean {
  if (value === undefined || value === null || value === '') {
    return true
  }

  return Array.isArray(value) && value.length === 0
}

/** Strips empty values but keeps `false` (boolean answers) in the payload. */
function toPayload(entry: Record<string, unknown>): Record<string, unknown> {
  const payload: Record<string, unknown> = {}

  for (const [key, value] of Object.entries(entry)) {
    if (!isEmpty(value)) {
      payload[key] = value
    }
  }

  return payload
}

function groupMap(answers: FormAnswersGroup | undefined): Record<number, Record<string, unknown>> {
  const groups = answers?.groups ?? []
  const map: Record<number, Record<string, unknown>> = {}

  if (Array.isArray(groups)) {
    groups.forEach((group, index) => {
      map[index] = group
    })
  } else {
    for (const [key, group] of Object.entries(groups)) {
      map[Number(key)] = group
    }
  }

  return map
}

function initialSectionState(section: FormSection, answers: FormAnswersGroup | undefined): SectionState {
  const groups = groupMap(answers)
  const indexes = Object.keys(groups)
    .map(Number)
    .sort((a, b) => a - b)

  if (!section.is_repeatable) {
    const single = groups[0] ?? groups[indexes[0]] ?? {}

    return { entries: [{ ...single }], savedIndexes: indexes.length > 0 ? [0] : [] }
  }

  if (indexes.length === 0) {
    return { entries: [{}], savedIndexes: [] }
  }

  return {
    entries: indexes.map((index) => ({ ...groups[index] })),
    savedIndexes: [...indexes],
  }
}

export default function DynamicForm({ template, answers, disabled = false, onSaveSection }: DynamicFormProps) {
  const { t } = useTranslation()
  const { push } = useAlert()

  const [sections, setSections] = useState<Record<number, SectionState>>(() => {
    const state: Record<number, SectionState> = {}

    for (const section of template.sections) {
      state[section.id] = initialSectionState(section, answers.find((group) => group.section_id === section.id))
    }

    return state
  })
  const [errors, setErrors] = useState<Record<number, Record<number, Record<string, string>>>>({})
  const [saving, setSaving] = useState<{ sectionId: number; entryIndex: number } | null>(null)

  const ordered = useMemo(
    () => template.sections.slice().sort((a, b) => a.sort_order - b.sort_order),
    [template],
  )

  const updateEntry = (sectionId: number, entryIndex: number, values: Record<string, unknown>): void => {
    setSections((prev) => {
      const sectionState = prev[sectionId]
      const entries = sectionState.entries.map((entry, index) => (index === entryIndex ? values : entry))

      return { ...prev, [sectionId]: { ...sectionState, entries } }
    })

    setErrors((prev) => {
      const sectionErrors = prev[sectionId]

      if (sectionErrors === undefined || sectionErrors[entryIndex] === undefined) {
        return prev
      }

      return { ...prev, [sectionId]: { ...sectionErrors, [entryIndex]: {} } }
    })
  }

  const validateEntry = (section: FormSection, entry: Record<string, unknown>): Record<string, string> => {
    const entryErrors: Record<string, string> = {}

    for (const field of section.fields) {
      if (!field.is_required) {
        continue
      }

      if (isEmpty(entry[field.key])) {
        entryErrors[field.key] = t('socioeconomic.form.required')
      }
    }

    return entryErrors
  }

  const saveEntry = async (section: FormSection, entryIndex: number): Promise<void> => {
    const sectionState = sections[section.id]
    const entry = sectionState.entries[entryIndex]
    const entryErrors = validateEntry(section, entry)

    setErrors((prev) => ({
      ...prev,
      [section.id]: { ...(prev[section.id] ?? {}), [entryIndex]: entryErrors },
    }))

    if (Object.keys(entryErrors).length > 0) {
      push(t('socioeconomic.form.validation_error'), { variant: 'info-needed' })

      return
    }

    setSaving({ sectionId: section.id, entryIndex })

    try {
      const serverErrors = await onSaveSection(section.id, entryIndex, toPayload(entry))

      if (serverErrors !== null) {
        setErrors((prev) => ({
          ...prev,
          [section.id]: { ...(prev[section.id] ?? {}), [entryIndex]: serverErrors },
        }))
        push(t('socioeconomic.form.validation_error'), { variant: 'info-needed' })

        return
      }

      setErrors((prev) => {
        const sectionErrors = { ...(prev[section.id] ?? {}) }
        delete sectionErrors[entryIndex]

        return { ...prev, [section.id]: sectionErrors }
      })

      setSections((prev) => {
        const sectionState = prev[section.id]
        const savedIndexes = sectionState.savedIndexes.includes(entryIndex)
          ? sectionState.savedIndexes
          : [...sectionState.savedIndexes, entryIndex]

        return { ...prev, [section.id]: { ...sectionState, savedIndexes } }
      })
    } finally {
      setSaving(null)
    }
  }

  const addEntry = (section: FormSection): void => {
    setSections((prev) => {
      const sectionState = prev[section.id]

      return { ...prev, [section.id]: { ...sectionState, entries: [...sectionState.entries, {}] } }
    })
  }

  const removeEntry = (section: FormSection, entryIndex: number): void => {
    setSections((prev) => {
      const sectionState = prev[section.id]
      const entries = sectionState.entries.filter((_, index) => index !== entryIndex)
      const savedIndexes = sectionState.savedIndexes
        .filter((index) => index !== entryIndex)
        .map((index) => (index > entryIndex ? index - 1 : index))

      return { ...prev, [section.id]: { entries, savedIndexes } }
    })

    setErrors((prev) => {
      const sectionErrors = prev[section.id]

      if (sectionErrors === undefined) {
        return prev
      }

      const remapped: Record<number, Record<string, string>> = {}

      for (const [index, entryFieldErrors] of Object.entries(sectionErrors)) {
        const oldIndex = Number(index)

        if (oldIndex === entryIndex) {
          continue
        }

        remapped[oldIndex > entryIndex ? oldIndex - 1 : oldIndex] = entryFieldErrors
      }

      return { ...prev, [section.id]: remapped }
    })
  }

  return (
    <div className="ed-ficha-dinamica">
      {ordered.map((section) => {
        const sectionState = sections[section.id] ?? { entries: [{}], savedIndexes: [] }
        const sectionErrors = errors[section.id] ?? {}

        if (section.is_repeatable) {
          return (
            <SectionCard key={section.id} section={section}>
              <RepeatableGroup
                section={section}
                entries={sectionState.entries}
                errors={sectionErrors}
                disabled={disabled}
                savingIndex={saving?.sectionId === section.id ? saving.entryIndex : null}
                onChangeEntry={(entryIndex, values) => updateEntry(section.id, entryIndex, values)}
                onAddEntry={() => addEntry(section)}
                onRemoveEntry={(entryIndex) => {
                  if (!sectionState.savedIndexes.includes(entryIndex)) {
                    removeEntry(section, entryIndex)
                  }
                }}
                onSaveEntry={(entryIndex) => void saveEntry(section, entryIndex)}
              />
            </SectionCard>
          )
        }

        const entry = sectionState.entries[0] ?? {}
        const entryErrors = sectionErrors[0] ?? {}

        return (
          <SectionCard
            key={section.id}
            section={section}
            footer={
              <Button
                type="button"
                size="sm"
                loading={saving?.sectionId === section.id && saving.entryIndex === 0}
                disabled={disabled || (saving !== null && saving.sectionId !== section.id)}
                onClick={() => void saveEntry(section, 0)}
              >
                <Save className="h-4 w-4" />
                {saving?.sectionId === section.id && saving.entryIndex === 0
                  ? t('socioeconomic.form.saving')
                  : t('socioeconomic.form.save_draft')}
              </Button>
            }
          >
            <div className="ed-malla">
              {section.fields
                .slice()
                .sort((a, b) => a.sort_order - b.sort_order)
                .map((field: FormField) => (
                  <FieldRenderer
                    key={field.id}
                    field={field}
                    value={entry[field.key]}
                    error={entryErrors[field.key]}
                    disabled={disabled}
                    onChange={(value) => updateEntry(section.id, 0, { ...entry, [field.key]: value })}
                  />
                ))}
            </div>
          </SectionCard>
        )
      })}
    </div>
  )
}
