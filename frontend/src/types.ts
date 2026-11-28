/**
 * Shared types of the EduSense client (API + WebSocket).
 *
 * @author Fanny Mayorga
 * @date   16-09-2026
 */

export type EvaluationArea = 'reading_writing' | 'math' | 'attention' | 'motor'

/**
 * Authenticated user returned by /api/v1/login and /api/v1/me.
 */
export interface SessionUser {
  id: number
  name: string
  email: string
  roles: string[]
  permissions: string[]
}

/**
 * Latest evaluation of a student, exposed by /api/v1/dashboard/summary.
 */
export interface StudentSummary {
  id: number
  full_name: string
  document_number: string | null
  grade: string | null
  last_area: EvaluationArea | null
  area_label: string | null
  score: number
  threshold: number | null
  alerted: boolean
  pending_sessions: number
}

/**
 * Dashboard summary exposed by /api/v1/dashboard/summary.
 */
export interface DashboardData {
  total_students: number
  evaluated_students: number
  pending_sessions_today: number
  active_plans: number
  active_alerts: number
  students: StudentSummary[]
}

/**
 * Result returned by POST /api/v1/psychopedagogic/evaluations.
 */
export interface EvaluationResult {
  score: number
  threshold: number
  alerted: boolean
}

/**
 * Payload validated by the evaluation endpoint (EvaluateStudentRequest).
 */
export interface EvaluatePayload {
  student_id: number
  survey_id: number
  answers: Record<number, number>
}

/**
 * Event received from the "evaluaciones" WebSocket channel.
 */
export interface EvaluationProcessedEvent {
  student: string
  student_id: number
  area: EvaluationArea
  score: number
  threshold: number
  alerted: boolean
  socket?: string
}

export interface Notification {
  id: number
  title: string
  message: string
  type: 'alerta' | 'info'
}

/**
 * Simple academic resource (course or period).
 */
export interface AcademicResource {
  id: number
  name: string
}

/**
 * Academic term for the catalog (GET /v1/academic/terms).
 */
export interface AcademicTerm {
  id: number
  name: string
  start_date: string
  end_date: string
  is_current: boolean
  enrollments_count: number
}

/**
 * Create/edit form of an academic term.
 */
export interface TermForm {
  name: string
  start_date: string
  end_date: string
  is_current: boolean
}

/**
 * Laravel page shape used by the endpoints that paginate (courses, terms...).
 */
export interface Paginator<T> {
  current_page: number
  data: T[]
  first_page_url: string | null
  from: number | null
  last_page: number
  last_page_url: string | null
  next_page_url: string | null
  prev_page_url: string | null
  path: string
  per_page: number
  to: number | null
  total: number
}

/**
 * A single node of the navigation tree served by GET /v1/menus. Nodes with
 * children render as collapsible groups (or top-level sections); nodes with a
 * route render as links. `label_key` is the i18n key of the label and `icon`
 * a key of the frontend lucide catalogue.
 */
export interface MenuNode {
  key: string
  label_key: string
  icon: string | null
  route: string | null
  children: MenuNode[]
}

// ─── Academic periods & calendar (Fase 1) ──────────────────────────────────

/**
 * Type of a sub-period of a term: quimester/trimester are roots, partial is
 * a child contained in its parent.
 */
export type PeriodType = 'quimester' | 'trimester' | 'partial'

/**
 * Parent reference included in a flat period listing.
 */
export interface PeriodParentRef {
  id: number
  name: string
}

/**
 * Sub-period of an academic term (GET /v1/academic/periods).
 */
export interface AcademicPeriod {
  id: number
  term_id: number
  parent_id: number | null
  type: PeriodType
  name: string
  sequence: number
  start_date: string
  end_date: string
  weight: string | null
  is_active: boolean
  created_at: string
  updated_at: string
  parent?: PeriodParentRef | null
  children?: AcademicPeriod[]
}

/**
 * Create/edit payload of a sub-period.
 */
export interface PeriodForm {
  term_id: number
  type: PeriodType
  parent_id?: number | null
  name: string
  sequence: number
  start_date: string
  end_date: string
  weight?: number | string | null
  is_active?: boolean
}

/**
 * Type of a calendar date.
 */
export type SchoolDayType = 'school_day' | 'holiday' | 'special'

/**
 * Calendar date registered in a term (GET /v1/academic/school-days).
 */
export interface SchoolDay {
  id: number
  term_id: number
  period_id: number | null
  date: string
  type: SchoolDayType
  description: string | null
  created_at: string
  updated_at: string
  period: { id: number; name: string } | null
}

/**
 * Create payload of a single calendar date.
 */
export interface SchoolDayForm {
  term_id: number
  date: string
  type: SchoolDayType
  description?: string | null
  period_id?: number | null
}

/**
 * Mass generation payload (ISO weekdays: 1 = Monday … 7 = Sunday).
 */
export interface GenerateSchoolDaysPayload {
  term_id: number
  start_date: string
  end_date: string
  weekdays: number[]
}

/**
 * Result of the mass generation: dates created and already existing skipped.
 */
export interface GenerateSchoolDaysResult {
  created: number
  skipped: number
}

/**
 * Counts of calendar dates by type.
 */
export type CalendarCounts = Record<SchoolDayType, number>

/**
 * Per-period breakdown of the calendar (GET .../terms/{term}/calendar).
 */
export interface CalendarPeriodCount {
  id: number
  parent_id: number | null
  name: string
  type: PeriodType
  sequence: number
  start_date: string
  end_date: string
  counts: CalendarCounts
}

/**
 * Calendar summary of an academic year.
 */
export interface CalendarSummary {
  term_id: number
  totals: CalendarCounts
  periods: CalendarPeriodCount[]
}

/**
 * Term + period tree + calendar counts in one call (GET .../terms/{term}/structure).
 */
export interface YearStructure {
  term: Omit<AcademicTerm, 'enrollments_count'>
  periods: AcademicPeriod[]
  calendar: CalendarCounts
}

// ─── Parallels & enrollments (Fase 1) ──────────────────────────────────────

/**
 * Structured parallel of a course within an academic year.
 */
export interface Parallel {
  id: number
  course_id: number
  term_id: number
  name: string
  capacity: number | null
  is_active: boolean
  created_at: string
  updated_at: string
  enrollments_count?: number
  course?: AcademicResource
  term?: { id: number; name: string }
}

/**
 * Create/edit payload of a parallel.
 */
export interface ParallelForm {
  course_id: number
  term_id: number
  name: string
  capacity?: number | null
  is_active?: boolean
}

/**
 * Bulk assignment payload: selected students of a course and year.
 */
export interface BulkEnrollmentPayload {
  course_id: number
  term_id: number
  parallel_id?: number | null
  student_ids: number[]
}

/**
 * Per-student failure of a bulk assignment.
 */
export interface BulkEnrollmentError {
  student_id: number
  message: string
}

/**
 * Result of POST /v1/academic/enrollments/bulk.
 */
export interface BulkEnrollmentResult {
  created: number
  updated: number
  failed: number
  errors: BulkEnrollmentError[]
}

/**
 * Student row of a parallel roster.
 */
export interface RosterStudent {
  id: number
  first_name: string
  last_name: string
  document_number: string | null
}

/**
 * Roster of a parallel (GET .../enrollments/roster).
 */
export interface ParallelRoster {
  parallel: Parallel
  students: RosterStudent[]
  total: number
}

// ─── Socioeconomic form (Fase 1) ───────────────────────────────────────────

/**
 * Field types supported by the dynamic form renderer.
 */
export type FormFieldType =
  | 'text'
  | 'textarea'
  | 'number'
  | 'decimal'
  | 'date'
  | 'select'
  | 'multiselect'
  | 'radio'
  | 'checkbox'
  | 'boolean'
  | 'currency'
  | 'phone'
  | 'email'

/**
 * Field definition served by GET /v1/socioeconomic/form-template.
 */
export interface FormField {
  id: number
  section_id: number
  key: string
  label_key: string
  type: FormFieldType
  options: string[] | null
  rules: string[] | null
  is_required: boolean
  help_text: string | null
  sort_order: number
}

/**
 * Ordered section of the template; repeatable sections hold several entries.
 */
export interface FormSection {
  id: number
  form_template_id: number
  label_key: string
  sort_order: number
  is_repeatable: boolean
  max_repeats: number | null
  fields: FormField[]
}

/**
 * Active template of the socioeconomic form.
 */
export interface FormTemplate {
  id: number
  key: string
  name: string
  is_active: boolean
  sections: FormSection[]
}

/**
 * Lifecycle of a socioeconomic form.
 */
export type SocioeconomicFormStatus = 'draft' | 'submitted'

/**
 * Socioeconomic form of a student (one per student).
 */
export interface SocioeconomicForm {
  id: number
  student_id: number
  template_id: number | null
  status: SocioeconomicFormStatus
  submitted_at: string | null
  created_at: string
  updated_at: string
}

/**
 * Form row as returned by the index endpoint (with its student).
 */
export interface SocioeconomicFormListItem extends SocioeconomicForm {
  student: FormStudentRef
  template?: { id: number; name: string } | null
}

/**
 * Student reference embedded in the socioeconomic endpoints.
 */
export interface FormStudentRef {
  id: number
  first_name: string
  last_name: string
  document_number: string | null
  full_name: string
  academic_status: string
}

/**
 * Stored answer of a form field (grouped by group_index for repeatable
 * sections).
 */
export interface SocioeconomicAnswer {
  id: number
  form_id: number
  field_id: number
  group_index: number
  value: unknown
}

/**
 * Answers of one section grouped by repeatable entry, as returned by
 * GET/PUT .../forms/{form}(/answers).
 */
export interface FormAnswersGroup {
  section_id: number
  label_key: string
  is_repeatable: boolean
  groups: Array<Record<string, unknown>> | Record<string, Record<string, unknown>>
}

/**
 * Payload of PUT .../forms/{form}/answers.
 */
export interface SaveAnswersPayload {
  section_id: number
  group_index?: number
  answers: Record<string, unknown>
}