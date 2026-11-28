import { useTranslation } from 'react-i18next'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import type { usePeriods } from '@/features/academic/features/periods/hooks/usePeriods'
import PeriodFormModal from '@/features/academic/features/periods/components/PeriodFormModal'
import type { AcademicPeriod } from '@/types'
import { formatDate } from '@/shared/utils/format'
import Button from '@/shared/components/ui/Button'
import Badge from '@/shared/components/ui/Badge'
import ConfirmDialog from '@/shared/components/ui/ConfirmDialog'

/**
 * Year structure view of the academic sub-periods: the period tree
 * (quimesters/trimesters with their partials nested below), create/edit modal
 * and delete confirmation. The term selector and reload live in the page;
 * all the state comes from `usePeriods`.
 *
 * @author Fanny Mayorga | @date 07-10-2026
 */

type PeriodsTreeProps = ReturnType<typeof usePeriods>

export default function PeriodsTree(props: PeriodsTreeProps) {
  const { t } = useTranslation()

  const {
    canCreate,
    canEdit,
    canDelete,
    term,
    roots,
    loading,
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
  } = props

  const childRows = (root: AcademicPeriod): AcademicPeriod[] => root.children ?? []

  const renderRow = (period: AcademicPeriod, esHijo: boolean) => (
    <tr key={period.id} className={esHijo ? 'ed-table__row ed-table__row--hija' : 'ed-table__row'}>
      <td className="ed-table__td">
        <span className={esHijo ? 'ed-periodo-hijo' : 'ed-table__resalto'}>
          {esHijo && <span aria-hidden="true">└ </span>}
          {period.name}
        </span>
      </td>
      <td className="ed-table__td">{t(`subperiods.type.${period.type}`)}</td>
      <td className="ed-table__td">
        {formatDate(period.start_date)} — {formatDate(period.end_date)}
      </td>
      <td className="ed-table__td">{period.weight ?? '—'}</td>
      <td className="ed-table__td">
        {period.is_active ? (
          <Badge tone="emerald">{t('subperiods.status.active')}</Badge>
        ) : (
          <Badge tone="stone">{t('subperiods.status.inactive')}</Badge>
        )}
      </td>
      <td className="ed-table__td">
        <div className="flex items-center gap-2">
          {canCreate && !esHijo && (
            <button
              type="button"
              onClick={() => openNew(period)}
              title={t('subperiods.actions.add_partial')}
              aria-label={t('subperiods.actions.add_partial')}
              className="ed-item-accion ed-item-accion--ok"
            >
              <Plus className="h-4 w-4" />
            </button>
          )}

          {canEdit && (
            <button
              type="button"
              onClick={() => openEdit(period)}
              title={t('subperiods.actions.edit')}
              aria-label={t('subperiods.actions.edit')}
              className="ed-item-accion"
            >
              <Pencil className="h-4 w-4" />
            </button>
          )}

          {canDelete && (
            <button
              type="button"
              onClick={() => requestDelete(period)}
              title={t('subperiods.actions.delete')}
              aria-label={t('subperiods.actions.delete')}
              className="ed-item-accion ed-item-accion--peligro"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          )}
        </div>
      </td>
    </tr>
  )

  return (
    <>
      <div className="ed-card">
        <div className="ed-toolbar">
          <p className="ed-toolbar__info">{t('subperiods.toolbar_hint')}</p>

          <div className="ed-toolbar__acciones">
            {canCreate && (
              <Button size="sm" onClick={() => openNew()}>
                <Plus className="h-4 w-4" />
                {t('subperiods.new_root')}
              </Button>
            )}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="ed-table">
            <thead className="ed-table__thead">
              <tr>
                <th scope="col" className="ed-table__th">{t('subperiods.table.name')}</th>
                <th scope="col" className="ed-table__th">{t('subperiods.table.type')}</th>
                <th scope="col" className="ed-table__th">{t('subperiods.table.dates')}</th>
                <th scope="col" className="ed-table__th">{t('subperiods.table.weight')}</th>
                <th scope="col" className="ed-table__th">{t('subperiods.table.status')}</th>
                <th scope="col" className="ed-table__th">{t('subperiods.table.actions')}</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                Array.from({ length: 4 }).map((_, index) => (
                  <tr key={index}>
                    {Array.from({ length: 6 }).map((__, cell) => (
                      <td key={cell} className="ed-cargando">
                        <div className="ed-skeleton" />
                      </td>
                    ))}
                  </tr>
                ))
              ) : roots.length === 0 ? (
                <tr>
                  <td colSpan={6} className="ed-vacio">
                    {t('subperiods.table.empty')}
                  </td>
                </tr>
              ) : (
                roots.flatMap((root) => [
                  renderRow(root, false),
                  ...childRows(root).map((child) => renderRow(child, true)),
                ])
              )}
            </tbody>
          </table>
        </div>
      </div>

      <p className="ed-pista">{t('subperiods.legend')}</p>

      <PeriodFormModal
        open={formOpen}
        editing={editing}
        form={form}
        fieldErrors={fieldErrors}
        submitting={submitting}
        roots={roots}
        term={term}
        onClose={closeForm}
        onChange={updateField}
        onSubmit={(event) => void submit(event)}
      />

      <ConfirmDialog
        open={deleting !== null}
        onClose={cancelDelete}
        onConfirm={() => void confirmDelete()}
        title={t('subperiods.confirm.delete_title')}
        message={t('subperiods.confirm.delete_message', { name: deleting?.name ?? '' })}
        confirmLabel={t('subperiods.confirm.confirm')}
        cancelLabel={t('subperiods.confirm.cancel')}
        executingLabel={t('subperiods.confirm.executing')}
        loading={confirmingDelete}
      />
    </>
  )
}
