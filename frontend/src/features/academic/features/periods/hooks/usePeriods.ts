import { useCallback, useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { isAxiosError } from 'axios'
import { useAuth } from '@/features/system/auth/hooks/useAuth'
import { fetchTerms } from '@/features/academic/services/academic.service'
import {
  createPeriod,
  deletePeriod,
  fetchYearStructure,
  updatePeriod,
} from '@/features/academic/services/periods.service'
import { useAlert } from '@/shared/components/ui/alertContext'
import type { AcademicPeriod, AcademicResource, PeriodType, YearStructure } from '@/types'

/**
 * Academic sub-periods module hook: owns the term selector, the year
 * structure (period tree), the create/edit modal with its client-side date
 * validation (term/parent containment, sibling overlap) and the delete
 * confirmation. The view only renders this state.
 *
 * @author Fanny Mayorga | @date 07-10-2026
 */

export interface PeriodFormState {
  type: PeriodType
  parent_id: number | null
  name: string
  sequence: string
  start_date: string
  end_date: string
  weight: string
  is_active: boolean
}

/** Maps a server-side validation field to the label shown in the alert. */
const FIELD_LABELS: Record<string, string> = {
  name: 'subperiods.form.name',
  type: 'subperiods.form.type',
  parent_id: 'subperiods.form.parent',
  sequence: 'subperiods.form.sequence',
  start_date: 'subperiods.form.start_date',
  end_date: 'subperiods.form.end_date',
  weight: 'subperiods.form.weight',
}

export function usePeriods() {
  const { t } = useTranslation()
  const { user } = useAuth()
  const { push } = useAlert()

  const isAdmin = user?.roles.includes('administrator') ?? false
  const can = (permission: string): boolean =>
    isAdmin || (user?.permissions ?? []).includes(permission)

  const canCreate = can('create_periods')
  const canEdit = can('edit_periods')
  const canDelete = can('delete_periods')

  const [terms, setTerms] = useState<AcademicResource[]>([])
  const [termId, setTermId] = useState<number | null>(null)
  const [structure, setStructure] = useState<YearStructure | null>(null)
  const [loading, setLoading] = useState<boolean>(true)
  const [error, setError] = useState<string | null>(null)

  const loadStructure = useCallback(
    async (id: number): Promise<void> => {
      setLoading(true)
      setError(null)

      try {
        setStructure(await fetchYearStructure(id))
      } catch {
        setStructure(null)
        setError(t('subperiods.messages.load_error'))
      } finally {
        setLoading(false)
      }
    },
    [t],
  )

  useEffect(() => {
    let cancelled = false

    void (async () => {
      try {
        const [all, current] = await Promise.all([fetchTerms(false), fetchTerms(true)])

        if (cancelled) {
          return
        }

        setTerms(all)
        setTermId(current[0]?.id ?? all[0]?.id ?? null)
      } catch {
        if (!cancelled) {
          setError(t('subperiods.messages.load_error'))
          setLoading(false)
        }
      }
    })()

    return () => {
      cancelled = true
    }
  }, [t])

  useEffect(() => {
    if (termId !== null) {
      void loadStructure(termId)
    }
  }, [termId, loadStructure])

  const roots = useMemo(() => structure?.periods ?? [], [structure])
  const term = useMemo(() => structure?.term ?? null, [structure])

  const [formOpen, setFormOpen] = useState<boolean>(false)
  const [editing, setEditing] = useState<AcademicPeriod | null>(null)
  const [form, setForm] = useState<PeriodFormState | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [submitting, setSubmitting] = useState<boolean>(false)

  const [deleting, setDeleting] = useState<AcademicPeriod | null>(null)
  const [confirmingDelete, setConfirmingDelete] = useState<boolean>(false)

  const openNew = useCallback(
    (parent: AcademicPeriod | null = null): void => {
      if (term === null) {
        return
      }

      const siblings = parent === null ? roots : (parent.children ?? [])
      const sequence = siblings.length + 1

      setEditing(null)
      setForm({
        type: parent === null ? 'quimester' : 'partial',
        parent_id: parent?.id ?? null,
        name: '',
        sequence: String(sequence),
        start_date: (parent?.start_date ?? term.start_date).slice(0, 10),
        end_date: (parent?.end_date ?? term.end_date).slice(0, 10),
        weight: '',
        is_active: true,
      })
      setFieldErrors({})
      setFormOpen(true)
    },
    [roots, term],
  )

  const openEdit = useCallback(
    (period: AcademicPeriod): void => {
      setEditing(period)
      setForm({
        type: period.type,
        parent_id: period.parent_id,
        name: period.name,
        sequence: String(period.sequence),
        start_date: period.start_date.slice(0, 10),
        end_date: period.end_date.slice(0, 10),
        weight: period.weight ?? '',
        is_active: period.is_active,
      })
      setFieldErrors({})
      setFormOpen(true)
    },
    [],
  )

  const closeForm = useCallback((): void => {
    setFormOpen(false)
    setEditing(null)
    setForm(null)
  }, [])

  const updateField = (field: keyof PeriodFormState, value: string | boolean | number | null): void => {
    setForm((prev) => (prev === null ? prev : { ...prev, [field]: value }))
    setFieldErrors((prev) => {
      const copy = { ...prev }
      delete copy[field]
      return copy
    })
  }

  const submit = async (event: FormEvent): Promise<void> => {
    event.preventDefault()

    if (form === null || term === null) {
      return
    }

    const errors: Record<string, string> = {}
    const missing: string[] = []

    const label = (key: string): string => t(key)

    if (form.name.trim() === '') {
      errors.name = t('subperiods.form.required')
      missing.push(label('subperiods.form.name'))
    }

    const sequence = Number(form.sequence)

    if (form.sequence.trim() === '' || !Number.isInteger(sequence) || sequence < 0) {
      errors.sequence = t('subperiods.validations.invalid_sequence')
      missing.push(label('subperiods.form.sequence'))
    }

    if (form.start_date === '') {
      errors.start_date = t('subperiods.form.required')
      missing.push(label('subperiods.form.start_date'))
    }

    if (form.end_date === '') {
      errors.end_date = t('subperiods.form.required')
      missing.push(label('subperiods.form.end_date'))
    } else if (form.start_date !== '' && form.end_date < form.start_date) {
      errors.end_date = t('subperiods.validations.end_after_start')
      missing.push(label('subperiods.form.end_date'))
    }

    if (form.weight.trim() !== '') {
      const weight = Number(form.weight)

      if (Number.isNaN(weight) || weight < 0 || weight > 100) {
        errors.weight = t('subperiods.validations.invalid_weight')
        missing.push(label('subperiods.form.weight'))
      }
    }

    const parent = form.parent_id === null ? null : (roots.find((root) => root.id === form.parent_id) ?? null)

    if (form.type === 'partial' && parent === null) {
      errors.parent_id = t('subperiods.validations.parent_required')
      missing.push(label('subperiods.form.parent'))
    }

    const rangeStart = (form.start_date ?? '').slice(0, 10)
    const rangeEnd = (form.end_date ?? '').slice(0, 10)

    if (errors.start_date === undefined && errors.end_date === undefined) {
      const termStart = term.start_date.slice(0, 10)
      const termEnd = term.end_date.slice(0, 10)

      if (rangeStart < termStart || rangeEnd > termEnd) {
        const key = rangeStart < termStart ? 'start_date' : 'end_date'
        errors[key] = t('subperiods.validations.out_of_term')
        missing.push(label(key === 'start_date' ? 'subperiods.form.start_date' : 'subperiods.form.end_date'))
      } else if (parent !== null) {
        const parentStart = parent.start_date.slice(0, 10)
        const parentEnd = parent.end_date.slice(0, 10)

        if (rangeStart < parentStart || rangeEnd > parentEnd) {
          const key = rangeStart < parentStart ? 'start_date' : 'end_date'
          errors[key] = t('subperiods.validations.out_of_parent')
          missing.push(
            label(key === 'start_date' ? 'subperiods.form.start_date' : 'subperiods.form.end_date'),
          )
        }
      }
    }

    if (
      errors.start_date === undefined &&
      errors.end_date === undefined &&
      errors.parent_id === undefined
    ) {
      const siblings = (parent === null ? roots : (parent.children ?? [])).filter(
        (sibling) => sibling.id !== editing?.id,
      )
      const overlaps = siblings.some(
        (sibling) =>
          sibling.start_date.slice(0, 10) <= rangeEnd && sibling.end_date.slice(0, 10) >= rangeStart,
      )

      if (overlaps) {
        errors.start_date = t('subperiods.validations.overlap')
        missing.push(label('subperiods.form.start_date'))
      }
    }

    setFieldErrors(errors)

    if (Object.keys(errors).length > 0) {
      push(t('subperiods.validations.missing_fields', { fields: missing.join(', ') }), {
        variant: 'info-needed',
      })

      return
    }

    setSubmitting(true)

    const payload = {
      term_id: term.id,
      type: form.type,
      parent_id: form.type === 'partial' ? form.parent_id : null,
      name: form.name.trim(),
      sequence,
      start_date: form.start_date,
      end_date: form.end_date,
      weight: form.weight.trim() === '' ? null : Number(form.weight),
      is_active: form.is_active,
    }

    try {
      if (editing !== null) {
        const updated = await updatePeriod(editing.id, payload)
        push(t('subperiods.messages.updated', { name: updated.name }), { variant: 'completed' })
      } else {
        const created = await createPeriod(payload)
        push(t('subperiods.messages.created', { name: created.name }), { variant: 'completed' })
      }

      setFormOpen(false)
      setEditing(null)
      setForm(null)

      if (termId !== null) {
        await loadStructure(termId)
      }
    } catch (reason) {
      if (isAxiosError(reason) && reason.response?.status === 422) {
        const details = reason.response.data?.errors as Record<string, string[]> | undefined

        if (details !== undefined) {
          const mapped: Record<string, string> = {}
          const labels: string[] = []

          for (const [field, messages] of Object.entries(details)) {
            mapped[field] = messages[0]

            const labelKey = FIELD_LABELS[field]

            if (labelKey !== undefined) {
              labels.push(t(labelKey))
            }
          }

          setFieldErrors(mapped)

          if (labels.length > 0) {
            push(t('subperiods.validations.missing_fields', { fields: labels.join(', ') }), {
              variant: 'info-needed',
            })
          }
        }
      } else {
        push(t('subperiods.messages.error_generic'), { variant: 'error' })
      }
    } finally {
      setSubmitting(false)
    }
  }

  const requestDelete = useCallback((period: AcademicPeriod): void => {
    setDeleting(period)
  }, [])

  const cancelDelete = useCallback((): void => {
    setDeleting(null)
  }, [])

  const confirmDelete = async (): Promise<void> => {
    if (deleting === null) {
      return
    }

    setConfirmingDelete(true)

    try {
      await deletePeriod(deleting.id)
      push(t('subperiods.messages.deleted', { name: deleting.name }), { variant: 'completed' })
      setDeleting(null)

      if (termId !== null) {
        await loadStructure(termId)
      }
    } catch (reason) {
      if (isAxiosError(reason) && reason.response?.status === 422) {
        push(t('subperiods.messages.delete_blocked'), { variant: 'info-needed' })
      } else {
        push(t('subperiods.messages.error_generic'), { variant: 'error' })
      }

      setDeleting(null)
    } finally {
      setConfirmingDelete(false)
    }
  }

  return {
    canCreate,
    canEdit,
    canDelete,
    terms,
    termId,
    setTermId,
    structure,
    term,
    roots,
    loading,
    error,
    reload: () => {
      if (termId !== null) {
        void loadStructure(termId)
      }
    },
    formOpen,
    editing,
    form,
    fieldErrors,
    submitting,
    openNew,
    openEdit,
    closeForm,
    updateField,
    submit,
    deleting,
    requestDelete,
    cancelDelete,
    confirmingDelete,
    confirmDelete,
  }
}
