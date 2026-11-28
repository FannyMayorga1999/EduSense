import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { ArrowLeft, CheckCircle2, Download, FileText } from 'lucide-react'
import type { useSocioeconomicFormDetail } from '@/features/psychopedagogic/features/socioeconomic/hooks/useSocioeconomicFormDetail'
import DynamicForm from '@/features/psychopedagogic/features/socioeconomic/components/DynamicForm'
import Button from '@/shared/components/ui/Button'
import Badge from '@/shared/components/ui/Badge'
import ConfirmDialog from '@/shared/components/ui/ConfirmDialog'
import PageHeader from '@/shared/components/ui/PageHeader'

/**
 * Filling page of one socioeconomic form: draft sections with per-section
 * saving through the dynamic renderer, submit with confirmation and PDF
 * download. Submitted forms render read-only.
 *
 * @author Fanny Mayorga | @date 08-10-2026
 */

type SocioeconomicFormViewProps = ReturnType<typeof useSocioeconomicFormDetail> & {
  formId: number
}

export default function SocioeconomicFormView(props: SocioeconomicFormViewProps) {
  const { t } = useTranslation()
  const navigate = useNavigate()

  const {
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
  } = props

  return (
    <section className="mod-socioeconomic space-y-6" aria-label={t('socioeconomic.title')}>
      <PageHeader
        title={
          form === null
            ? t('socioeconomic.title')
            : t('socioeconomic.form.title', { name: form.student.full_name })
        }
        subtitle={
          form === null
            ? t('socioeconomic.subtitle')
            : `${form.student.document_number ?? '—'} · ${
                form.template?.name ?? t('socioeconomic.title')
              }`
        }
      >
        <div className="ed-toolbar__acciones">
            <Button variant="secondary" size="sm" onClick={() => navigate('/socioeconomic')}>
              <ArrowLeft className="h-4 w-4" />
              {t('socioeconomic.actions.back')}
            </Button>

            {canExport && form !== null && (
              <Button
                variant="secondary"
                size="sm"
                loading={downloading}
                onClick={() => void downloadPdf()}
              >
                <Download className="h-4 w-4" />
                {t('socioeconomic.actions.download_pdf')}
              </Button>
            )}

            {form !== null && form.status === 'draft' && !readOnly && (
              <Button size="sm" onClick={requestSubmit}>
                <CheckCircle2 className="h-4 w-4" />
                {t('socioeconomic.actions.submit')}
              </Button>
            )}
        </div>
      </PageHeader>

      {form !== null && (
        <div className="ed-resumen">
          {form.status === 'submitted' ? (
            <Badge tone="emerald">{t('socioeconomic.status.submitted')}</Badge>
          ) : (
            <Badge tone="sky">{t('socioeconomic.status.draft')}</Badge>
          )}

          <span className="ed-pista">
            <FileText className="inline h-4 w-4" />{' '}
            {form.status === 'draft'
              ? t('socioeconomic.form.draft_hint')
              : t('socioeconomic.form.submitted_hint')}
          </span>
        </div>
      )}

      {loading && <p className="ed-pista">{t('socioeconomic.form.loading')}</p>}

      {!loading && error !== null && <p className="ed-alerta">{error}</p>}

      {!loading && error === null && template !== null && form !== null && (
        <DynamicForm
          key={formKey}
          template={template}
          answers={answers}
          disabled={readOnly}
          onSaveSection={saveSection}
        />
      )}

      <ConfirmDialog
        open={confirmSubmit}
        onClose={() => setConfirmSubmit(false)}
        onConfirm={() => void confirmSubmitForm()}
        title={t('socioeconomic.form.confirm_submit_title')}
        message={t('socioeconomic.form.confirm_submit_message')}
        confirmLabel={t('socioeconomic.form.confirm')}
        cancelLabel={t('socioeconomic.form.cancel')}
        executingLabel={t('socioeconomic.form.saving')}
        loading={submitting}
      />
    </section>
  )
}
