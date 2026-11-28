import { api } from '@/services/http'
import type {
  BulkEnrollmentPayload,
  BulkEnrollmentResult,
  Paginator,
  Parallel,
  ParallelForm,
  ParallelRoster,
} from '@/types'

/**
 * API calls of the structured parallels and bulk enrollment module.
 *
 * @author Fanny Mayorga | @date 07-10-2026
 */

/**
 * Paginated parallels of a course and academic year (with enrollments count).
 */
export async function fetchParallels(params: {
  course_id?: number
  term_id?: number
  is_active?: boolean
  page?: number
  per_page?: number
}): Promise<Paginator<Parallel>> {
  const { data } = await api.get<{ data: Paginator<Parallel> }>('/v1/academic/parallels', { params })

  return data.data
}

/**
 * Creates a parallel for a course and academic year.
 */
export async function createParallel(payload: ParallelForm): Promise<Parallel> {
  const { data } = await api.post<{ data: Parallel }>('/v1/academic/parallels', payload)

  return data.data
}

/**
 * Updates a parallel (name, capacity or active state).
 */
export async function updateParallel(id: number, payload: Partial<ParallelForm>): Promise<Parallel> {
  const { data } = await api.put<{ data: Parallel }>(`/v1/academic/parallels/${id}`, payload)

  return data.data
}

/**
 * Deletes a parallel (legacy strings of its enrollments are preserved).
 */
export async function deleteParallel(id: number): Promise<void> {
  await api.delete(`/v1/academic/parallels/${id}`)
}

/**
 * Roster of the active students assigned to a parallel.
 */
export async function fetchRoster(parallelId: number): Promise<ParallelRoster> {
  const { data } = await api.get<{ data: ParallelRoster }>('/v1/academic/enrollments/roster', {
    params: { parallel_id: parallelId },
  })

  return data.data
}

/**
 * Bulk assignment of selected students to a course, parallel and year;
 * per-student failures (duplicate enrollment or capacity) are reported
 * without aborting the operation.
 */
export async function bulkAssign(payload: BulkEnrollmentPayload): Promise<BulkEnrollmentResult> {
  const { data } = await api.post<{ data: BulkEnrollmentResult }>('/v1/academic/enrollments/bulk', payload)

  return data.data
}
