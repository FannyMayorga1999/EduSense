import { useCallback, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { isAxiosError } from 'axios'
import { useAuth } from '@/features/system/auth/hooks/useAuth'
import {
  downloadFormPdf,
  fetchForm,
  fetchFormTemplate,
  saveAnswers,
  submitForm,
} from '@/features/psychopedagogic/services/socioeconomic.service'
import { useAlert } from '@/shared/components/ui/alertContext'
import type {
  FormAnswersGroup,
  FormTemplate,
  SaveAnswersPayload,
  SocioeconomicFormListItem,
} from '@/types'

/**
 * Detail of one socioeconomic form: template + answers loading, section
 * draft saving (PUT .../answers with `answers.<field>` 422 mapping), submit
 * with the missing-required report and PDF download.
 *
 * @author Fanny Mayorga | @date 08-10-2026
 */

function mapAnswerErrors(reason: unknown): Record<string, string> {
  if (!isAxiosError(reason) || reason.response?.status !== 422) {
    return {}
  }

  const details = reason.response.data?.errors as Record<string, string[]> | undefined

  if (details === undefined) {
    return {}
  }

  const mapped: Record<string, string> = {}

  for (const [key, messages] of Object.entries(details)) {
    mapped[key.replace(/^answers\./, '')] = messages[0]
  }

  return mapped
}

export function useSocioeconomicFormDetail(formId: number) {
  const { t } = useTranslation()
  const { user } = useAuth()
  const { push } = useAlert()

  const isAdmin = user?.roles.includes('administrator') ?? false
  const can = (permission: string): boolean =>
    isAdmin || (user?.permissions ?? []).includes(permission)

  const canEdit = can('edit_socioeconomic')
  const canExport = can('export_socioeconomic')

  const [template, setTemplate] = useState<FormTemplate | null>(null)
  const [form, setForm] = useState<SocioeconomicFormListItem | null>(null)
  const [answers, setAnswers] = useState<FormAnswersGroup[]>([])
  const [loading, setLoading] = useState<boolean>(true)
  const [error, setError] = useState<string | null>(null)
  const [formKey, setFormKey] = useState<number>(0)
  const [submitting, setSubmitting] = useState<boolean>(false)
  const [confirmSubmit, setConfirmSubmit] = useState<boolean>(false)
  const [downloading, setDownloading] = useState<boolean>(false)

  const load = useCallback(async (): Promise<void> => {
    setLoading(true)
    setError(null)

    try {
      const [templateData, detail] = await Promise.all([fetchFormTemplate(), fetchForm(formId)])

      setTemplate(templateData)
      setForm(detail.form)
      setAnswers(detail.answers)
      setFormKey((prev) => prev + 1)
    } catch {
      setError(t('socioeconomic.messages.load_error'))
    } finally {
      setLoading(false)
    }
  }, [formId, t])

  useEffect(() => {
    void load()
  }, [load])

  const saveSection = async (
    sectionId: number,
    groupIndex: number,
    payload: Record<string, unknown>,
  ): Promise<Record<string, string> | null> => {
    try {
      const updated = await saveAnswers(formId, {
        section_id: sectionId,
        group_index: groupIndex,
        answers: payload,
      } satisfies SaveAnswersPayload)

      setAnswers(updated)
      push(t('socioeconomic.messages.saved'), { variant: 'completed' })

      return null
    } catch (reason) {
      const mapped = mapAnswerErrors(reason)

      if (Object.keys(mapped).length === 0) {
        push(t('socioeconomic.messages.error_generic'), { variant: 'error' })
      }

      return mapped
    }
  }

  const requestSubmit = (): void => {
    setConfirmSubmit(true)
  }

  const confirmSubmitForm = async (): Promise<boolean> => {
    setSubmitting(true)

    try {
      const updated = await submitForm(formId)

      setForm((prev) => (prev === null ? prev : { ...prev, ...updated }))
      setFormKey((prev) => prev + 1)
      setConfirmSubmit(false)
      push(t('socioeconomic.messages.submitted'), { variant: 'completed' })

      return true
    } catch (reason) {
      const mapped = mapAnswerErrors(reason)
      const labels = Object.keys(mapped)
        .map((key) => {
          const field = template?.sections
            .flatMap((section) => section.fields)
            .find((candidate) => candidate.key === key)

          return field === undefined ? key : t(field.label_key)
        })
        .join(', ')

      setConfirmSubmit(false)

      if (labels !== '') {
        push(t('socioeconomic.form.submit_missing', { fields: labels }), { variant: 'info-needed' })
      } else {
        push(t('socioeconomic.messages.error_generic'), { variant: 'error' })
      }

      return false
    } finally {
      setSubmitting(false)
    }
  }

  const downloadPdf = async (): Promise<void> => {
    if (form === null) {
      return
    }

    setDownloading(true)

    try {
      await downloadFormPdf(form.id, form.student_id)
    } catch {
      push(t('socioeconomic.messages.error_generic'), { variant: 'error' })
    } finally {
      setDownloading(false)
    }
  }

  const readOnly = form !== null && (form.status === 'submitted' || !canEdit)

  return {
    canExport,
    template,
    form,
    answers,
    loading,
    error,
    formKey,
    readOnly,
    saveSection,
    confirmSubmit,
    setConfirmSubmit,
    requestSubmit,
    submitting,
    confirmSubmitForm,
    downloadPdf,
    downloading,
    reload: load,
  }
}
