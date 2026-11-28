import { useTranslation } from 'react-i18next'
import { Pencil, Plus, Save, Trash2, Users, X } from 'lucide-react'
import type { useParallels } from '@/features/academic/features/enrollments/hooks/useParallels'
import type { useRoster } from '@/features/academic/features/enrollments/hooks/useRoster'
import RosterModal from '@/features/academic/features/enrollments/components/RosterModal'
import type { Parallel } from '@/types'
import Button from '@/shared/components/ui/Button'
import Input from '@/shared/components/ui/Input'
import Field from '@/shared/components/ui/Field'
import Badge from '@/shared/components/ui/Badge'
import Checkbox from '@/shared/components/ui/Checkbox'
import Modal from '@/shared/components/ui/Modal'
import Select from '@/shared/components/ui/Select'
import PaginatedTable from '@/shared/components/ui/PaginatedTable'
import ConfirmDialog from '@/shared/components/ui/ConfirmDialog'
import PageHeader from '@/shared/components/ui/PageHeader'

/**
 * Structured parallels view: course/term filters, paginated listing with
 * capacity and enrolled counts, plus create/edit/delete. All the state
 * comes from the `useParallels` hook; here only the presentation is rendered.
 *
 * @author Fanny Mayorga | @date 08-10-2026
 */

type EnrollmentsViewProps = ReturnType<typeof useParallels> & {
  roster: ReturnType<typeof useRoster>
}

export default function EnrollmentsView(props: EnrollmentsViewProps) {
  const { t } = useTranslation()

  const {
    canManage,
    canViewRoster,
    courses,
    terms,
    courseId,
    setCourseId,
    termId,
    setTermId,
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
    formOpen,
    editing,
    form,
    fieldErrors,
    submitting,
    openNew,
    openEdit,
    closeForm,
    updateField,
    submit,
    deleting,
    requestDelete,
    cancelDelete,
    confirmingDelete,
    confirmDelete,
    roster,
  } = props

  const columns = [
    {
      key: 'name',
      header: t('parallels.table.name'),
      render: (parallel: Parallel) => <span className="ed-table__resalto">{parallel.name}</span>,
    },
    {
      key: 'capacity',
      header: t('parallels.table.capacity'),
      render: (parallel: Parallel) => (
        <>{parallel.capacity === null ? t('parallels.capacity_unlimited') : parallel.capacity}</>
      ),
    },
    {
      key: 'enrollments',
      header: t('parallels.table.enrollments'),
      render: (parallel: Parallel) => <>{parallel.enrollments_count}</>,
    },
    {
      key: 'status',
      header: t('parallels.table.status'),
      render: (parallel: Parallel) =>
        parallel.is_active ? (
          <Badge tone="emerald">{t('parallels.status.active')}</Badge>
        ) : (
          <Badge tone="stone">{t('parallels.status.inactive')}</Badge>
        ),
    },
    {
      key: 'actions',
      header: t('parallels.table.actions'),
      render: (parallel: Parallel) => (
        <div className="flex items-center gap-2">
          {canViewRoster && (
            <button
              type="button"
              onClick={() => roster.openRoster(parallel)}
              title={t('parallels.actions.roster')}
              aria-label={t('parallels.actions.roster')}
              className="ed-item-accion ed-item-accion--ok"
            >
              <Users className="h-4 w-4" />
            </button>
          )}

          {canManage && (
            <button
              type="button"
              onClick={() => openEdit(parallel)}
              title={t('parallels.actions.edit')}
              aria-label={t('parallels.actions.edit')}
              className="ed-item-accion"
            >
              <Pencil className="h-4 w-4" />
            </button>
          )}

          {canManage && (
            <button
              type="button"
              onClick={() => requestDelete(parallel)}
              title={t('parallels.actions.delete')}
              aria-label={t('parallels.actions.delete')}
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
    <section className="mod-academic space-y-6" aria-label={t('enrollments.title')}>
      <PageHeader title={t('enrollments.title')} subtitle={t('enrollments.subtitle')} />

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
        getRowKey={(parallel) => parallel.id}
        emptyMessage={t('parallels.table.empty')}
        toolbar={
          <>
            <p className="ed-toolbar__info">{t('enrollments.select_parallel')}</p>

            <div className="ed-toolbar__acciones" role="group" aria-label={t('parallels.filters.label')}>
              <Select
                aria-label={t('parallels.table.course')}
                value={courseId === null ? '' : String(courseId)}
                onChange={(event) => setCourseId(Number(event.target.value))}
              >
                {courses.map((course) => (
                  <option key={course.id} value={course.id}>
                    {course.name}
                  </option>
                ))}
              </Select>

              <Select
                aria-label={t('parallels.term')}
                value={termId === null ? '' : String(termId)}
                onChange={(event) => setTermId(Number(event.target.value))}
              >
                {terms.map((term) => (
                  <option key={term.id} value={term.id}>
                    {term.name}
                  </option>
                ))}
              </Select>
            </div>

            {canManage && (
              <div className="ed-toolbar__acciones">
                <Button size="sm" onClick={openNew}>
                  <Plus className="h-4 w-4" />
                  {t('parallels.new')}
                </Button>
              </div>
            )}
          </>
        }
      />

      <div>
        <Modal
          open={formOpen}
          onClose={closeForm}
          title={t(editing !== null ? 'parallels.form.title_edit' : 'parallels.form.title_create')}
          size="wide"
          as="form"
          onSubmit={(event) => void submit(event)}
          footer={
            <div className="ed-acciones ed-acciones--simple">
              <Button variant="secondary" type="button" onClick={closeForm} className="ed-acciones__ancho">
                <X className="h-4 w-4" />
                {t('parallels.confirm.cancel')}
              </Button>
              <Button type="submit" loading={submitting} className="ed-acciones__ancho">
                <Save className="h-4 w-4" />
                {submitting ? t('parallels.form.saving') : t('parallels.form.save')}
              </Button>
            </div>
          }
        >
          <Field label={t('parallels.form.name')} htmlFor="parallel_name" error={fieldErrors.name}>
            <Input
              id="parallel_name"
              value={form.name}
              maxLength={10}
              onChange={(event) => updateField('name', event.target.value)}
              placeholder="A"
            />
          </Field>

          <p className="ed-pista">{t('parallels.form.name_hint')}</p>

          <Field label={t('parallels.form.capacity')} htmlFor="parallel_capacity" error={fieldErrors.capacity}>
            <Input
              id="parallel_capacity"
              type="number"
              min={1}
              max={1000}
              value={form.capacity}
              onChange={(event) => updateField('capacity', event.target.value)}
              placeholder="35"
            />
          </Field>

          <p className="ed-pista">{t('parallels.form.capacity_hint')}</p>

          <Checkbox
            variant="toggle"
            labelFirst
            label={t('parallels.form.is_active')}
            checked={form.is_active}
            onChange={(event) => updateField('is_active', event.target.checked)}
          />
        </Modal>

        <ConfirmDialog
          open={deleting !== null}
          onClose={cancelDelete}
          onConfirm={() => void confirmDelete()}
          title={t('parallels.confirm.delete_title')}
          message={t('parallels.confirm.delete_message', { name: deleting?.name ?? '' })}
          confirmLabel={t('parallels.confirm.confirm')}
          cancelLabel={t('parallels.confirm.cancel')}
          executingLabel={t('parallels.confirm.executing')}
          loading={confirmingDelete}
        />

        <RosterModal {...roster} />

        <ConfirmDialog
          open={roster.confirmOpen}
          onClose={() => roster.setConfirmOpen(false)}
          onConfirm={() => void roster.confirmAssign()}
          title={t('enrollments.bulk.confirm_title')}
          message={t('enrollments.bulk.confirm_message', {
            count: roster.selected.length,
            parallel: roster.parallel?.name ?? '',
          })}
          confirmLabel={t('enrollments.bulk.confirm')}
          cancelLabel={t('enrollments.bulk.cancel')}
          executingLabel={t('enrollments.bulk.processing')}
          loading={roster.assigning}
        />
      </div>
    </section>
  )
}
