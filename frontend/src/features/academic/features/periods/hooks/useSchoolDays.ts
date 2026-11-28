import { useCallback, useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { isAxiosError } from 'axios'
import { useAuth } from '@/features/system/auth/hooks/useAuth'
import {
  createSchoolDay,
  deleteSchoolDay,
  fetchCalendar,
  fetchSchoolDays,
  generateSchoolDays,
  updateSchoolDay,
} from '@/features/academic/services/periods.service'
import { useAlert } from '@/shared/components/ui/alertContext'
import type { CalendarSummary, SchoolDay, SchoolDayType, YearStructure } from '@/types'

/**
 * School-day calendar panel hook: loads the marked dates of the visible
 * month plus the year summary (totals and counts per sub-period), and owns
 * the single-date modal (register/reclassify/delete) and the mass generation
 * modal. Reloads after every mutation.
 *
 * @author Fanny Mayorga | @date 07-10-2026
 */

export interface DayFormState {
  type: SchoolDayType
  description: string
  period_id: number | null
}

export interface GenerateState {
  start_date: string
  end_date: string
  weekdays: number[]
}

function toISODate(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

export function useSchoolDays(term: YearStructure['term'] | null, reloadKey = 0) {
  const termId = term?.id ?? null
  const { t } = useTranslation()
  const { user } = useAuth()
  const { push } = useAlert()

  const isAdmin = user?.roles.includes('administrator') ?? false
  const canManage = isAdmin || (user?.permissions ?? []).includes('manage_school_days')

  const [month, setMonth] = useState<Date>(() => new Date())
  const [marks, setMarks] = useState<SchoolDay[]>([])
  const [summary, setSummary] = useState<CalendarSummary | null>(null)
  const [loading, setLoading] = useState<boolean>(true)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async (): Promise<void> => {
    void reloadKey

    if (termId === null) {
      setMarks([])
      setSummary(null)
      setLoading(false)
      setError(null)

      return
    }

    setLoading(true)
    setError(null)

    try {
      const from = toISODate(new Date(month.getFullYear(), month.getMonth(), 1))
      const to = toISODate(new Date(month.getFullYear(), month.getMonth() + 1, 0))
      const [days, calendar] = await Promise.all([
        fetchSchoolDays({ term_id: termId, from, to }),
        fetchCalendar(termId),
      ])

      setMarks(days.data)
      setSummary(calendar)
    } catch {
      setError(t('calendar.messages.load_error'))
    } finally {
      setLoading(false)
    }
  }, [termId, month, reloadKey, t])

  useEffect(() => {
    void load()
  }, [load])

  const [dayOpen, setDayOpen] = useState<boolean>(false)
  const [editingDay, setEditingDay] = useState<SchoolDay | null>(null)
  const [selectedDate, setSelectedDate] = useState<string | null>(null)
  const [dayForm, setDayForm] = useState<DayFormState | null>(null)
  const [dayErrors, setDayErrors] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState<boolean>(false)

  const [deletingDay, setDeletingDay] = useState<SchoolDay | null>(null)
  const [confirmingDelete, setConfirmingDelete] = useState<boolean>(false)

  const openDay = useCallback(
    (date: string): void => {
      if (!canManage) {
        return
      }

      const existing = marks.find((mark) => mark.date.slice(0, 10) === date) ?? null

      setSelectedDate(date)
      setEditingDay(existing)
      setDayForm(
        existing !== null
          ? {
              type: existing.type,
              description: existing.description ?? '',
              period_id: existing.period?.id ?? null,
            }
          : { type: 'school_day', description: '', period_id: null },
      )
      setDayErrors({})
      setDayOpen(true)
    },
    [canManage, marks],
  )

  const closeDay = useCallback((): void => {
    setDayOpen(false)
    setEditingDay(null)
    setSelectedDate(null)
    setDayForm(null)
  }, [])

  const updateDayField = (field: keyof DayFormState, value: string | number | null): void => {
    setDayForm((prev) => (prev === null ? prev : { ...prev, [field]: value }))
    setDayErrors((prev) => {
      const copy = { ...prev }
      delete copy[field]
      return copy
    })
  }

  const submitDay = async (event: FormEvent): Promise<void> => {
    event.preventDefault()

    if (dayForm === null || selectedDate === null || termId === null) {
      return
    }

    setSaving(true)

    const description = dayForm.description.trim() === '' ? null : dayForm.description.trim()

    try {
      if (editingDay !== null) {
        await updateSchoolDay(editingDay.id, { type: dayForm.type, description })
        push(t('calendar.messages.updated'), { variant: 'completed' })
      } else {
        await createSchoolDay({
          term_id: termId,
          date: selectedDate,
          type: dayForm.type,
          description,
          period_id: dayForm.period_id,
        })
        push(t('calendar.messages.created'), { variant: 'completed' })
      }

      closeDay()
      await load()
    } catch (reason) {
      if (isAxiosError(reason) && reason.response?.status === 422) {
        const details = reason.response.data?.errors as Record<string, string[]> | undefined

        if (details !== undefined) {
          const mapped: Record<string, string> = {}

          for (const [field, messages] of Object.entries(details)) {
            mapped[field] = messages[0]
          }

          setDayErrors(mapped)
        }
      } else {
        push(t('calendar.messages.error_generic'), { variant: 'error' })
      }
    } finally {
      setSaving(false)
    }
  }

  const requestDeleteDay = useCallback((day: SchoolDay): void => {
    setDeletingDay(day)
  }, [])

  const cancelDeleteDay = useCallback((): void => {
    setDeletingDay(null)
  }, [])

  const confirmDeleteDay = async (): Promise<void> => {
    if (deletingDay === null) {
      return
    }

    setConfirmingDelete(true)

    try {
      await deleteSchoolDay(deletingDay.id)
      push(t('calendar.messages.deleted'), { variant: 'completed' })
      setDeletingDay(null)
      setDayOpen(false)
      await load()
    } catch {
      push(t('calendar.messages.error_generic'), { variant: 'error' })
      setDeletingDay(null)
    } finally {
      setConfirmingDelete(false)
    }
  }

  const [genOpen, setGenOpen] = useState<boolean>(false)
  const [gen, setGen] = useState<GenerateState>({ start_date: '', end_date: '', weekdays: [1, 2, 3, 4, 5] })
  const [genErrors, setGenErrors] = useState<Record<string, string>>({})
  const [generating, setGenerating] = useState<boolean>(false)

  const openGenerate = useCallback((): void => {
    setGen({
      start_date: (term?.start_date ?? '').slice(0, 10),
      end_date: (term?.end_date ?? '').slice(0, 10),
      weekdays: [1, 2, 3, 4, 5],
    })
    setGenErrors({})
    setGenOpen(true)
  }, [term])

  const closeGenerate = useCallback((): void => {
    setGenOpen(false)
  }, [])

  const updateGenerate = (field: keyof GenerateState, value: string | number[]): void => {
    setGen((prev) => ({ ...prev, [field]: value }))
    setGenErrors((prev) => {
      const copy = { ...prev }
      delete copy[field]
      return copy
    })
  }

  const toggleWeekday = (weekday: number): void => {
    setGen((prev) => ({
      ...prev,
      weekdays: prev.weekdays.includes(weekday)
        ? prev.weekdays.filter((day) => day !== weekday)
        : [...prev.weekdays, weekday].sort((a, b) => a - b),
    }))
    setGenErrors((prev) => {
      const copy = { ...prev }
      delete copy.weekdays
      return copy
    })
  }

  const submitGenerate = async (event: FormEvent): Promise<void> => {
    event.preventDefault()

    if (termId === null) {
      return
    }

    const errors: Record<string, string> = {}

    if (gen.start_date === '') {
      errors.start_date = t('calendar.required')
    }

    if (gen.end_date === '') {
      errors.end_date = t('calendar.required')
    } else if (gen.start_date !== '' && gen.end_date < gen.start_date) {
      errors.end_date = t('calendar.end_after_start')
    }

    if (gen.weekdays.length === 0) {
      errors.weekdays = t('calendar.weekdays_required')
    }

    setGenErrors(errors)

    if (Object.keys(errors).length > 0) {
      return
    }

    setGenerating(true)

    try {
      const result = await generateSchoolDays({
        term_id: termId,
        start_date: gen.start_date,
        end_date: gen.end_date,
        weekdays: gen.weekdays,
      })

      push(t('calendar.messages.generated', { created: result.created, skipped: result.skipped }), {
        variant: 'completed',
      })
      setGenOpen(false)
      await load()
    } catch (reason) {
      if (isAxiosError(reason) && reason.response?.status === 422) {
        const details = reason.response.data?.errors as Record<string, string[]> | undefined

        if (details !== undefined) {
          const mapped: Record<string, string> = {}

          for (const [field, messages] of Object.entries(details)) {
            mapped[field] = messages[0]
          }

          setGenErrors(mapped)
        }
      } else {
        push(t('calendar.messages.error_generic'), { variant: 'error' })
      }
    } finally {
      setGenerating(false)
    }
  }

  return {
    canManage,
    month,
    setMonth,
    marks,
    summary,
    loading,
    error,
    reload: load,
    openDay,
    dayOpen,
    editingDay,
    selectedDate,
    dayForm,
    dayErrors,
    saving,
    closeDay,
    updateDayField,
    submitDay,
    deletingDay,
    requestDeleteDay,
    cancelDeleteDay,
    confirmingDelete,
    confirmDeleteDay,
    genOpen,
    gen,
    genErrors,
    generating,
    openGenerate,
    closeGenerate,
    updateGenerate,
    toggleWeekday,
    submitGenerate,
  }
}
