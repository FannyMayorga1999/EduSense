import { api } from '@/services/http'
import type {
  FormAnswersGroup,
  FormTemplate,
  Paginator,
  SaveAnswersPayload,
  SocioeconomicForm,
  SocioeconomicFormListItem,
} from '@/types'

/**
 * API calls of the student socioeconomic form (template, drafts, submission
 * and PDF download as blob).
 *
 * @author Fanny Mayorga | @date 07-10-2026
 */

/**
 * Structure of the form: ordered sections with their fields, types, options
 * and rules.
 */
export async function fetchFormTemplate(): Promise<FormTemplate> {
  const { data } = await api.get<{ data: FormTemplate }>('/v1/socioeconomic/form-template')

  return data.data
}

/**
 * Paginated socioeconomic forms; filters `student_id` and `status`.
 */
export async function fetchForms(params: {
  student_id?: number
  status?: string
  page?: number
  per_page?: number
}): Promise<Paginator<SocioeconomicFormListItem>> {
  const { data } = await api.get<{ data: Paginator<SocioeconomicFormListItem> }>('/v1/socioeconomic/forms', {
    params,
  })

  return data.data
}

/**
 * Creates the draft form of a student (one form per student).
 */
export async function createForm(studentId: number): Promise<SocioeconomicForm> {
  const { data } = await api.post<{ data: SocioeconomicForm }>('/v1/socioeconomic/forms', {
    student_id: studentId,
  })

  return data.data
}

/**
 * Form with its answers grouped by section and repeatable entry.
 */
export async function fetchForm(formId: number): Promise<{ form: SocioeconomicFormListItem; answers: FormAnswersGroup[] }> {
  const { data } = await api.get<{ data: { form: SocioeconomicFormListItem; answers: FormAnswersGroup[] } }>(
    `/v1/socioeconomic/forms/${formId}`,
  )

  return data.data
}

/**
 * Saves (upserts) the answers of a section without duplicating them; pass
 * `group_index` for repeatable sections.
 */
export async function saveAnswers(formId: number, payload: SaveAnswersPayload): Promise<FormAnswersGroup[]> {
  const { data } = await api.put<{ data: FormAnswersGroup[] }>(`/v1/socioeconomic/forms/${formId}/answers`, payload)

  return data.data
}

/**
 * Submits the form; the backend validates every required field and returns
 * 422 with `answers.<field_key>` errors when something is missing.
 */
export async function submitForm(formId: number): Promise<SocioeconomicForm> {
  const { data } = await api.post<{ data: SocioeconomicForm }>(`/v1/socioeconomic/forms/${formId}/submit`)

  return data.data
}

/**
 * Deletes a socioeconomic form and its answers.
 */
export async function deleteForm(formId: number): Promise<void> {
  await api.delete(`/v1/socioeconomic/forms/${formId}`)
}

/**
 * Downloads the PDF report of a form as a blob.
 */
export async function downloadFormPdf(formId: number, studentId: number): Promise<void> {
  const { data } = await api.get(`/v1/socioeconomic/forms/${formId}/pdf`, {
    responseType: 'blob',
  })

  const blob = data instanceof Blob ? data : new Blob([data as BlobPart], { type: 'application/pdf' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')

  link.href = url
  link.download = `ficha_socioeconomica_${studentId}.pdf`
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}
