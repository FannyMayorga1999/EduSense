import { useCallback, useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'
import { isAxiosError } from 'axios'
import { useAuth } from '@/features/system/auth/hooks/useAuth'
import { createForm, deleteForm, fetchForms } from '@/features/psychopedagogic/services/socioeconomic.service'
import { fetchStudents } from '@/features/academic/features/students/api/students.service'
import usePagination from '@/shared/hooks/usePagination'
import { useAlert } from '@/shared/components/ui/alertContext'
import type { SocioeconomicFormListItem, SocioeconomicFormStatus } from '@/types'
import type { StudentListItem } from '@/features/academic/features/students/types'

/**
 * Listing of the socioeconomic forms: status/student filters, pagination,
 * creation of the draft of a student (navigating to its form page) and
 * deletion. The form filling lives in `useSocioeconomicFormDetail`.
 *
 * @author Fanny Mayorga | @date 08-10-2026
 */

export function useSocioeconomicForms() {
  const { t } = useTranslation()
  const { user } = useAuth()
  const { push } = useAlert()
  const navigate = useNavigate()

  const isAdmin = user?.roles.includes('administrator') ?? false
  const can = (permission: string): boolean =>
    isAdmin || (user?.permissions ?? []).includes(permission)

  const canEdit = can('edit_socioeconomic')
  const canExport = can('export_socioeconomic')

  const [status, setStatus] = useState<SocioeconomicFormStatus | ''>('')
  const [studentId, setStudentId] = useState<number | null>(null)
  const [studentLabel, setStudentLabel] = useState<string | null>(null)

  const [students, setStudents] = useState<StudentListItem[]>([])
  const [search, setSearch] = useState<string>('')
  const [searching, setSearching] = useState<boolean>(false)
  const [suggestions, setSuggestions] = useState<StudentListItem[]>([])

  const [createOpen, setCreateOpen] = useState<boolean>(false)
  const [createFormStudent, setCreateFormStudent] = useState<string>('')
  const [creating, setCreating] = useState<boolean>(false)

  const [deleting, setDeleting] = useState<SocioeconomicFormListItem | null>(null)
  const [confirmingDelete, setConfirmingDelete] = useState<boolean>(false)

  const pagination = usePagination<SocioeconomicFormListItem>({
    fetch: (page, limit) =>
      fetchForms({
        status: status === '' ? undefined : status,
        student_id: studentId ?? undefined,
        page,
        per_page: limit,
      }),
    deps: [status, studentId],
    errorMessage: t('socioeconomic.messages.load_error'),
    initialLimit: 15,
  })

  useEffect(() => {
    let cancelled = false

    void (async () => {
      try {
        const page = await fetchStudents({ page: 1, per_page: 100 })

        if (!cancelled) {
          setStudents(page.data)
        }
      } catch {
        if (!cancelled) {
          push(t('socioeconomic.messages.error_generic'), { variant: 'error' })
        }
      }
    })()

    return () => {
      cancelled = true
    }
  }, [push, t])

  useEffect(() => {
    const needle = search.trim()

    if (needle === '') {
      setSuggestions([])

      return
    }

    let cancelled = false
    setSearching(true)

    const handle = window.setTimeout(() => {
      void fetchStudents({ search: needle, page: 1, per_page: 8 })
        .then((page) => {
          if (!cancelled) {
            setSuggestions(page.data)
          }
        })
        .catch(() => {
          if (!cancelled) {
            setSuggestions([])
          }
        })
        .finally(() => {
          if (!cancelled) {
            setSearching(false)
          }
        })
    }, 300)

    return () => {
      cancelled = true
      window.clearTimeout(handle)
      setSearching(false)
    }
  }, [search])

  const pickStudent = (student: StudentListItem): void => {
    setStudentId(student.id)
    setStudentLabel(student.full_name)
    setSearch('')
    setSuggestions([])
    pagination.goToPage(1)
  }

  const clearStudent = (): void => {
    setStudentId(null)
    setStudentLabel(null)
    pagination.goToPage(1)
  }

  const changeStatus = (next: SocioeconomicFormStatus | ''): void => {
    setStatus(next)
    pagination.goToPage(1)
  }

  const openCreate = useCallback((): void => {
    setCreateFormStudent('')
    setCreateOpen(true)
  }, [])

  const submitCreate = async (event: FormEvent): Promise<void> => {
    event.preventDefault()

    if (createFormStudent === '') {
      return
    }

    setCreating(true)

    try {
      const form = await createForm(Number(createFormStudent))
      setCreateOpen(false)
      push(t('socioeconomic.messages.created'), { variant: 'completed' })
      navigate(`/socioeconomic/${form.id}`)
    } catch (reason) {
      if (isAxiosError(reason) && reason.response?.status === 422) {
        const details = reason.response.data?.errors as Record<string, string[]> | undefined

        push(
          details?.student_id?.[0] ?? t('socioeconomic.messages.already_exists'),
          { variant: 'info-needed' },
        )
      } else {
        push(t('socioeconomic.messages.error_generic'), { variant: 'error' })
      }
    } finally {
      setCreating(false)
    }
  }

  const openForm = (form: SocioeconomicFormListItem): void => {
    navigate(`/socioeconomic/${form.id}`)
  }

  const requestDelete = (form: SocioeconomicFormListItem): void => {
    setDeleting(form)
  }

  const cancelDelete = (): void => {
    setDeleting(null)
  }

  const confirmDelete = async (): Promise<void> => {
    if (deleting === null) {
      return
    }

    setConfirmingDelete(true)

    try {
      await deleteForm(deleting.id)
      push(t('socioeconomic.messages.deleted'), { variant: 'completed' })
      setDeleting(null)
      pagination.reload()
    } catch {
      push(t('socioeconomic.messages.error_generic'), { variant: 'error' })
      setDeleting(null)
    } finally {
      setConfirmingDelete(false)
    }
  }

  return {
    canEdit,
    canExport,
    status,
    changeStatus,
    studentLabel,
    clearStudent,
    search,
    setSearch,
    searching,
    suggestions,
    pickStudent,
    students,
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
    createOpen,
    openCreate,
    closeCreate: () => setCreateOpen(false),
    createFormStudent,
    setCreateFormStudent,
    creating,
    submitCreate,
    openForm,
    deleting,
    requestDelete,
    cancelDelete,
    confirmingDelete,
    confirmDelete,
  }
}
