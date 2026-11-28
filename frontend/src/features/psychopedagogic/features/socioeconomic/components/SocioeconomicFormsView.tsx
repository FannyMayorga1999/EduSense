import { useTranslation } from 'react-i18next'
import { FileText, Plus, Search, Trash2, X } from 'lucide-react'
import type { useSocioeconomicForms } from '@/features/psychopedagogic/features/socioeconomic/hooks/useSocioeconomicForms'
import type { SocioeconomicFormListItem, SocioeconomicFormStatus } from '@/types'
import Button from '@/shared/components/ui/Button'
import Input from '@/shared/components/ui/Input'
import Field from '@/shared/components/ui/Field'
import Badge from '@/shared/components/ui/Badge'
import Modal from '@/shared/components/ui/Modal'
import Select from '@/shared/components/ui/Select'
import PaginatedTable from '@/shared/components/ui/PaginatedTable'
import ConfirmDialog from '@/shared/components/ui/ConfirmDialog'
import PageHeader from '@/shared/components/ui/PageHeader'
import { formatDate } from '@/shared/utils/format'

/**
 * Listing of the socioeconomic forms: status and student filters, draft/
 * submitted states, open, delete and creation of the draft of a student.
 * All the state comes from the `useSocioeconomicForms` hook.
 *
 * @author Fanny Mayorga | @date 08-10-2026
 */

type SocioeconomicFormsViewProps = ReturnType<typeof useSocioeconomicForms>

export default function SocioeconomicFormsView(props: SocioeconomicFormsViewProps) {
  const { t } = useTranslation()

  const {
    canEdit,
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
    data,
    loading,
    error,
    page,
    totalPages,
    limit,
    total,
    from,
    to,
    goToPage,
    changeLimit,
    createOpen,
    openCreate,
    closeCreate,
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
  } = props

  const columns = [
    {
      key: 'student',
      header: t('socioeconomic.table.student'),
      render: (form: SocioeconomicFormListItem) => (
        <span className="ed-table__resalto">{form.student.full_name}</span>
      ),
    },
    {
      key: 'document',
      header: t('socioeconomic.table.document'),
      render: (form: SocioeconomicFormListItem) => <>{form.student.document_number ?? '—'}</>,
    },
    {
      key: 'status',
      header: t('socioeconomic.table.status'),
      render: (form: SocioeconomicFormListItem) =>
        form.status === 'submitted' ? (
          <Badge tone="emerald">{t('socioeconomic.status.submitted')}</Badge>
        ) : (
          <Badge tone="sky">{t('socioeconomic.status.draft')}</Badge>
        ),
    },
    {
      key: 'submitted_at',
      header: t('socioeconomic.table.submitted_at'),
      render: (form: SocioeconomicFormListItem) => (
        <>{form.submitted_at === null ? '—' : formatDate(form.submitted_at)}</>
      ),
    },
    {
      key: 'updated',
      header: t('socioeconomic.table.updated'),
      render: (form: SocioeconomicFormListItem) => <>{formatDate(form.updated_at)}</>,
    },
    {
      key: 'actions',
      header: t('socioeconomic.table.actions'),
      render: (form: SocioeconomicFormListItem) => (
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => openForm(form)}
            title={t(form.status === 'draft' ? 'socioeconomic.actions.fill' : 'socioeconomic.actions.view')}
            aria-label={t(form.status === 'draft' ? 'socioeconomic.actions.fill' : 'socioeconomic.actions.view')}
            className="ed-item-accion ed-item-accion--ok"
          >
            <FileText className="h-4 w-4" />
          </button>

          {canEdit && (
            <button
              type="button"
              onClick={() => requestDelete(form)}
              title={t('socioeconomic.actions.delete')}
              aria-label={t('socioeconomic.actions.delete')}
              className="ed-item-accion ed-item-accion--peligro"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          )}
        </div>
      ),
    },
  ]

  return (
    <section className="mod-socioeconomic space-y-6" aria-label={t('socioeconomic.title')}>
      <PageHeader title={t('socioeconomic.title')} subtitle={t('socioeconomic.subtitle')} />

      <PaginatedTable
        data={data}
        loading={loading}
        error={error}
        page={page}
        totalPages={totalPages}
        onChange={goToPage}
        limit={limit}
        onChangeLimit={changeLimit}
        total={total}
        from={from}
        to={to}
        columns={columns}
        getRowKey={(form) => form.id}
        emptyMessage={t('socioeconomic.table.empty')}
        toolbar={
          <>
            <div className="ed-toolbar__acciones" role="group" aria-label={t('socioeconomic.filters.label')}>
              <Select
                aria-label={t('socioeconomic.table.status')}
                value={status}
                onChange={(event) => changeStatus(event.target.value as SocioeconomicFormStatus | '')}
              >
                <option value="">{t('socioeconomic.filters.all_status')}</option>
                <option value="draft">{t('socioeconomic.status.draft')}</option>
                <option value="submitted">{t('socioeconomic.status.submitted')}</option>
              </Select>

              {studentLabel !== null ? (
                <span className="ed-chip">
                  {studentLabel}
                  <button
                    type="button"
                    className="ed-chip__x"
                    onClick={clearStudent}
                    aria-label={t('socioeconomic.filters.clear_student')}
                    title={t('socioeconomic.filters.clear_student')}
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ) : (
                <div className="ed-buscador">
                  <Search className="ed-buscador__icono" aria-hidden />
                  <Input
                    type="search"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder={t('socioeconomic.filters.search_student')}
                    aria-label={t('socioeconomic.filters.search_student')}
                  />

                  {suggestions.length > 0 && (
                    <ul className="ed-buscador__sugerencias">
                      {suggestions.map((student) => (
                        <li key={student.id}>
                          <button type="button" onClick={() => pickStudent(student)}>
                            {student.full_name}
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}

                  {searching && <span className="ed-pista">{t('socioeconomic.filters.searching')}</span>}
                </div>
              )}
            </div>

            {canEdit && (
              <div className="ed-toolbar__acciones">
                <Button size="sm" onClick={openCreate}>
                  <Plus className="h-4 w-4" />
                  {t('socioeconomic.actions.new')}
                </Button>
              </div>
            )}
          </>
        }
      />

      <div>
        <Modal
          open={createOpen}
          onClose={closeCreate}
          title={t('socioeconomic.actions.new')}
          size="md"
          as="form"
          onSubmit={(event) => void submitCreate(event)}
          footer={
            <div className="ed-acciones ed-acciones--simple">
              <Button variant="secondary" type="button" onClick={closeCreate} className="ed-acciones__ancho">
                <X className="h-4 w-4" />
                {t('socioeconomic.form.cancel')}
              </Button>
              <Button type="submit" loading={creating} disabled={createFormStudent === ''} className="ed-acciones__ancho">
                {t('socioeconomic.form.title_create')}
              </Button>
            </div>
          }
        >
          <Field label={t('socioeconomic.form.student_label')} htmlFor="form_student">
            <Select
              id="form_student"
              value={createFormStudent}
              onChange={(event) => setCreateFormStudent(event.target.value)}
            >
              <option value="">{t('socioeconomic.form.student_placeholder')}</option>

              {students.map((student) => (
                <option key={student.id} value={student.id}>
                  {student.full_name}
                </option>
              ))}
            </Select>
          </Field>

          <p className="ed-pista">{t('socioeconomic.form.create_hint')}</p>
        </Modal>

        <ConfirmDialog
          open={deleting !== null}
          onClose={cancelDelete}
          onConfirm={() => void confirmDelete()}
          title={t('socioeconomic.confirm.delete_title')}
          message={t('socioeconomic.confirm.delete_message')}
          confirmLabel={t('socioeconomic.confirm.confirm')}
          cancelLabel={t('socioeconomic.confirm.cancel')}
          executingLabel={t('socioeconomic.form.saving')}
          loading={confirmingDelete}
        />
      </div>
    </section>
  )
}
