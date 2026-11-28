import { api } from '@/services/http'
import type {
  AcademicPeriod,
  CalendarSummary,
  GenerateSchoolDaysPayload,
  GenerateSchoolDaysResult,
  Paginator,
  PeriodForm,
  SchoolDay,
  SchoolDayForm,
  SchoolDayType,
  YearStructure,
} from '@/types'

/**
 * API calls of the academic periods and school-day calendar module.
 *
 * @author Fanny Mayorga | @date 07-10-2026
 */

/**
 * Paginated sub-periods of an academic year (optionally by type or parent).
 */
export async function fetchPeriods(
  termId: number,
  page = 1,
  perPage = 15,
  extra: { type?: string; parent_id?: number | null } = {},
): Promise<Paginator<AcademicPeriod>> {
  const { data } = await api.get<{ data: Paginator<AcademicPeriod> }>('/v1/academic/periods', {
    params: { term_id: termId, page, per_page: perPage, ...extra },
  })

  return data.data
}

/**
 * Period tree of a term: roots (quimester/trimester) with their `children`.
 */
export async function fetchPeriodTree(termId: number): Promise<AcademicPeriod[]> {
  const { data } = await api.get<{ data: AcademicPeriod[] }>(`/v1/academic/terms/${termId}/periods`)

  return data.data
}

/**
 * Creates a sub-period (validated against the term and parent ranges).
 */
export async function createPeriod(payload: PeriodForm): Promise<AcademicPeriod> {
  const { data } = await api.post<{ data: AcademicPeriod }>('/v1/academic/periods', payload)

  return data.data
}

/**
 * Updates a sub-period (full payload, same as the PUT endpoint).
 */
export async function updatePeriod(id: number, payload: Partial<PeriodForm>): Promise<AcademicPeriod> {
  const { data } = await api.put<{ data: AcademicPeriod }>(`/v1/academic/periods/${id}`, payload)

  return data.data
}

/**
 * Deletes a sub-period. The backend returns 422 when it still has children.
 */
export async function deletePeriod(id: number): Promise<void> {
  await api.delete(`/v1/academic/periods/${id}`)
}

/**
 * Calendar dates of a term, optionally limited to a range or type (used to
 * mark the visible month of the calendar panel).
 */
export async function fetchSchoolDays(params: {
  term_id: number
  from?: string
  to?: string
  type?: SchoolDayType
  per_page?: number
}): Promise<Paginator<SchoolDay>> {
  const { data } = await api.get<{ data: Paginator<SchoolDay> }>('/v1/academic/school-days', {
    params: { per_page: 100, ...params },
  })

  return data.data
}

/**
 * Registers a single date in the calendar.
 */
export async function createSchoolDay(payload: SchoolDayForm): Promise<SchoolDay> {
  const { data } = await api.post<{ data: SchoolDay }>('/v1/academic/school-days', payload)

  return data.data
}

/**
 * Updates a calendar date (type, description or period).
 */
export async function updateSchoolDay(id: number, payload: Partial<SchoolDayForm>): Promise<SchoolDay> {
  const { data } = await api.put<{ data: SchoolDay }>(`/v1/academic/school-days/${id}`, payload)

  return data.data
}

/**
 * Removes a date from the calendar.
 */
export async function deleteSchoolDay(id: number): Promise<void> {
  await api.delete(`/v1/academic/school-days/${id}`)
}

/**
 * Mass generation of school days for a date range; existing dates are skipped.
 */
export async function generateSchoolDays(payload: GenerateSchoolDaysPayload): Promise<GenerateSchoolDaysResult> {
  const { data } = await api.post<{ data: GenerateSchoolDaysResult }>('/v1/academic/school-days/generate', payload)

  return data.data
}

/**
 * Calendar summary of a term: totals and counts per sub-period.
 */
export async function fetchCalendar(termId: number): Promise<CalendarSummary> {
  const { data } = await api.get<{ data: CalendarSummary }>(`/v1/academic/terms/${termId}/calendar`)

  return data.data
}

/**
 * Term + period tree + calendar counts in a single call.
 */
export async function fetchYearStructure(termId: number): Promise<YearStructure> {
  const { data } = await api.get<{ data: YearStructure }>(`/v1/academic/terms/${termId}/structure`)

  return data.data
}
