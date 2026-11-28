import { useCallback, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAuth } from '@/features/system/auth/hooks/useAuth'
import { bulkAssign, fetchRoster } from '@/features/academic/services/enrollments.service'
import { fetchStudents } from '@/features/academic/features/students/api/students.service'
import { useAlert } from '@/shared/components/ui/alertContext'
import type { BulkEnrollmentResult, Parallel, RosterStudent } from '@/types'
import type { StudentListItem } from '@/features/academic/features/students/types'

/**
 * Roster of a parallel and bulk assignment: loads the students of the
 * parallel plus the assignable candidates, keeps the multi-selection and
 * executes POST /enrollments/bulk with its per-student error report.
 *
 * @author Fanny Mayorga | @date 08-10-2026
 */

export function useRoster(onAssigned?: () => void) {
  const { t } = useTranslation()
  const { user } = useAuth()
  const { push } = useAlert()

  const isAdmin = user?.roles.includes('administrator') ?? false
  const canManage =
    isAdmin || (user?.permissions ?? []).includes('manage_enrollments')

  const [parallel, setParallel] = useState<Parallel | null>(null)
  const [roster, setRoster] = useState<RosterStudent[]>([])
  const [rosterTotal, setRosterTotal] = useState<number>(0)
  const [loading, setLoading] = useState<boolean>(false)
  const [candidates, setCandidates] = useState<StudentListItem[]>([])
  const [search, setSearch] = useState<string>('')
  const [selected, setSelected] = useState<number[]>([])
  const [confirmOpen, setConfirmOpen] = useState<boolean>(false)
  const [assigning, setAssigning] = useState<boolean>(false)
  const [result, setResult] = useState<BulkEnrollmentResult | null>(null)

  const load = useCallback(
    async (target: Parallel): Promise<void> => {
      setLoading(true)
      setResult(null)

      try {
        const [rosterData, studentsPage] = await Promise.all([
          fetchRoster(target.id),
          fetchStudents({ page: 1, per_page: 100 }),
        ])

        setRoster(rosterData.students)
        setRosterTotal(rosterData.total)
        setCandidates(studentsPage.data)
      } catch {
        push(t('enrollments.messages.load_error'), { variant: 'error' })
      } finally {
        setLoading(false)
      }
    },
    [push, t],
  )

  const openRoster = useCallback(
    (target: Parallel): void => {
      setParallel(target)
      setSearch('')
      setSelected([])
      setConfirmOpen(false)
      setResult(null)
      void load(target)
    },
    [load],
  )

  const closeRoster = useCallback((): void => {
    setParallel(null)
    setSearch('')
    setSelected([])
    setResult(null)
  }, [])

  const rosterIds = new Set(roster.map((student) => student.id))
  const needle = search.trim().toLowerCase()

  const available = candidates.filter(
    (student) =>
      !rosterIds.has(student.id) &&
      (needle === '' ||
        student.full_name.toLowerCase().includes(needle) ||
        (student.document_number ?? '').toLowerCase().includes(needle)),
  )

  const visibleIds = available.map((student) => student.id)
  const allVisibleSelected = visibleIds.length > 0 && visibleIds.every((id) => selected.includes(id))

  const toggleStudent = (id: number): void => {
    setSelected((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]))
  }

  const toggleAllVisible = (): void => {
    setSelected((prev) => {
      if (allVisibleSelected) {
        return prev.filter((id) => !visibleIds.includes(id))
      }

      return Array.from(new Set([...prev, ...visibleIds]))
    })
  }

  const requestAssign = (): void => {
    if (selected.length === 0) {
      push(t('enrollments.bulk.select_students'), { variant: 'info-needed' })

      return
    }

    setConfirmOpen(true)
  }

  const confirmAssign = async (): Promise<void> => {
    if (parallel === null || selected.length === 0) {
      return
    }

    setAssigning(true)

    try {
      const outcome = await bulkAssign({
        course_id: parallel.course_id,
        term_id: parallel.term_id,
        parallel_id: parallel.id,
        student_ids: selected,
      })

      setResult(outcome)
      setConfirmOpen(false)
      setSelected([])
      await load(parallel)
      onAssigned?.()
    } catch {
      push(t('enrollments.messages.error_generic'), { variant: 'error' })
      setConfirmOpen(false)
    } finally {
      setAssigning(false)
    }
  }

  /** Resolves a student id of the error report to a human name. */
  const studentName = (studentId: number): string => {
    const candidate = candidates.find((student) => student.id === studentId)

    if (candidate !== undefined) {
      return candidate.full_name
    }

    const member = roster.find((student) => student.id === studentId)

    return member === undefined ? `#${studentId}` : `${member.last_name}, ${member.first_name}`
  }

  return {
    canManage,
    parallel,
    roster,
    rosterTotal,
    loading,
    search,
    setSearch,
    available,
    selected,
    allVisibleSelected,
    toggleStudent,
    toggleAllVisible,
    requestAssign,
    confirmOpen,
    setConfirmOpen,
    assigning,
    confirmAssign,
    result,
    studentName,
    openRoster,
    closeRoster,
  }
}
