import { useCallback, useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { isAxiosError } from 'axios'
import { useAuth } from '@/features/system/auth/hooks/useAuth'
import { fetchCourses, fetchTerms } from '@/features/academic/services/academic.service'
import { createParallel, deleteParallel, fetchParallels, updateParallel } from '@/features/academic/services/enrollments.service'
import usePagination from '@/shared/hooks/usePagination'
import { useAlert } from '@/shared/components/ui/alertContext'
import type { AcademicResource, Parallel } from '@/types'

/**
 * Structured parallels module hook: course/term filters, the paginated
 * listing and the create/edit/delete of a parallel (name, capacity, active).
 * The roster and bulk assignment live in `useRoster`.
 *
 * @author Fanny Mayorga | @date 08-10-2026
 */

export interface ParallelFormState {
  name: string
  capacity: string
  is_active: boolean
}

const EMPTY_FORM: ParallelFormState = { name: '', capacity: '', is_active: true }

/** Maps a server-side validation field to the label shown in the alert. */
const FIELD_LABELS: Record<string, string> = {
  name: 'parallels.form.name',
  capacity: 'parallels.form.capacity',
}

export function useParallels() {
  const { t } = useTranslation()
  const { user } = useAuth()
  const { push } = useAlert()

  const isAdmin = user?.roles.includes('administrator') ?? false
  const can = (permission: string): boolean =>
    isAdmin || (user?.permissions ?? []).includes(permission)

  const canManage = can('manage_parallels')
  const canViewRoster = can('view_enrollments')

  const [courses, setCourses] = useState<AcademicResource[]>([])
  const [terms, setTerms] = useState<AcademicResource[]>([])
  const [courseId, setCourseId] = useState<number | null>(null)
  const [termId, setTermId] = useState<number | null>(null)

  useEffect(() => {
    let cancelled = false

    void (async () => {
      try {
        const [courseList, termList, current] = await Promise.all([
          fetchCourses(),
          fetchTerms(false),
          fetchTerms(true),
        ])

        if (cancelled) {
          return
        }

        setCourses(courseList)
        setTerms(termList)
        setCourseId((prev) => prev ?? courseList[0]?.id ?? null)
        setTermId((prev) => prev ?? current[0]?.id ?? termList[0]?.id ?? null)
      } catch {
        if (!cancelled) {
          push(t('parallels.messages.load_error'), { variant: 'error' })
        }
      }
    })()

    return () => {
      cancelled = true
    }
  }, [push, t])

  const pagination = usePagination<Parallel>({
    fetch: (page, limit) =>
      fetchParallels({
        course_id: courseId ?? 0,
        term_id: termId ?? 0,
        page,
        per_page: limit,
      }),
    deps: [courseId, termId],
    errorMessage: t('parallels.messages.load_error'),
    initialLimit: 15,
  })

  const [formOpen, setFormOpen] = useState<boolean>(false)
  const [editing, setEditing] = useState<Parallel | null>(null)
  const [form, setForm] = useState<ParallelFormState>(EMPTY_FORM)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [submitting, setSubmitting] = useState<boolean>(false)

  const [deleting, setDeleting] = useState<Parallel | null>(null)
  const [confirmingDelete, setConfirmingDelete] = useState<boolean>(false)

  const openNew = useCallback((): void => {
    setEditing(null)
    setForm(EMPTY_FORM)
    setFieldErrors({})
    setFormOpen(true)
  }, [])

  const openEdit = useCallback((parallel: Parallel): void => {
    setEditing(parallel)
    setForm({
      name: parallel.name,
      capacity: parallel.capacity === null ? '' : String(parallel.capacity),
      is_active: parallel.is_active,
    })
    setFieldErrors({})
    setFormOpen(true)
  }, [])

  const closeForm = useCallback((): void => {
    setFormOpen(false)
    setEditing(null)
  }, [])

  const updateField = (field: keyof ParallelFormState, value: string | boolean): void => {
    setForm((prev) => ({ ...prev, [field]: value }))
    setFieldErrors((prev) => {
      const copy = { ...prev }
      delete copy[field]
      return copy
    })
  }

  const submit = async (event: FormEvent): Promise<void> => {
    event.preventDefault()

    if (courseId === null || termId === null) {
      return
    }

    const errors: Record<string, string> = {}
    const missing: string[] = []

    if (form.name.trim() === '') {
      errors.name = t('parallels.form.required')
      missing.push(t('parallels.form.name'))
    } else if (form.name.trim().length > 10) {
      errors.name = t('parallels.validations.name_max')
      missing.push(t('parallels.form.name'))
    }

    let capacity: number | null = null

    if (form.capacity.trim() !== '') {
      const parsed = Number(form.capacity)

      if (!Number.isInteger(parsed) || parsed < 1 || parsed > 1000) {
        errors.capacity = t('parallels.validations.capacity_range')
        missing.push(t('parallels.form.capacity'))
      } else {
        capacity = parsed
      }
    }

    setFieldErrors(errors)

    if (Object.keys(errors).length > 0) {
      push(t('parallels.validations.missing_fields', { fields: missing.join(', ') }), {
        variant: 'info-needed',
      })

      return
    }

    setSubmitting(true)

    try {
      if (editing !== null) {
        const updated = await updateParallel(editing.id, {
          name: form.name.trim(),
          capacity,
          is_active: form.is_active,
        })
        push(t('parallels.messages.updated', { name: updated.name }), { variant: 'completed' })
      } else {
        const created = await createParallel({
          course_id: courseId,
          term_id: termId,
          name: form.name.trim(),
          capacity,
          is_active: form.is_active,
        })
        push(t('parallels.messages.created', { name: created.name }), { variant: 'completed' })
      }

      setFormOpen(false)
      setEditing(null)
      pagination.reload()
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
            push(t('parallels.validations.missing_fields', { fields: labels.join(', ') }), {
              variant: 'info-needed',
            })
          }
        }
      } else {
        push(t('parallels.messages.error_generic'), { variant: 'error' })
      }
    } finally {
      setSubmitting(false)
    }
  }

  const requestDelete = useCallback((parallel: Parallel): void => {
    setDeleting(parallel)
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
      await deleteParallel(deleting.id)
      push(t('parallels.messages.deleted', { name: deleting.name }), { variant: 'completed' })
      setDeleting(null)
      pagination.reload()
    } catch {
      push(t('parallels.messages.error_generic'), { variant: 'error' })
      setDeleting(null)
    } finally {
      setConfirmingDelete(false)
    }
  }

  return {
    canManage,
    canViewRoster,
    courses,
    terms,
    courseId,
    setCourseId,
    termId,
    setTermId,
    data: pagination.data,
    loading: pagination.loading,
    error: pagination.error,
    page: pagination.page,
    totalPages: pagination.totalPages,
    limit: pagination.limit,
    total: pagination.total,
    from: pagination.from,
    to: pagination.to,
    goToPage: pagination.goToPage,
    changeLimit: pagination.changeLimit,
    reload: pagination.reload,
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
