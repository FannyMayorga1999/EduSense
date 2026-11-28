import { useTranslation } from 'react-i18next'
import { Eye, Pencil, Plus, UserCheck, UserX, Users, X } from 'lucide-react'
import type { useStudents } from '@/features/academic/features/students/hooks/useStudents'
import StudentFormModal from '@/features/academic/features/students/components/StudentFormModal'
import StudentImportModal from '@/features/academic/features/students/components/StudentImportModal'
import StudentDetailDrawer from '@/features/academic/features/students/components/StudentDetailDrawer'
import { formatDate } from '@/shared/utils/format'
import { academicStatusView } from '@/features/academic/features/students/utils/academicStatus'
import type { StudentListItem } from '../types'
import Button from '@/shared/components/ui/Button'
import Input from '@/shared/components/ui/Input'
import MultiSelect from '@/shared/components/ui/MultiSelect'
import ActiveFilters from '@/shared/components/ui/ActiveFilters'
import Badge from '@/shared/components/ui/Badge'
import Checkbox from '@/shared/components/ui/Checkbox'
import StatusBadge from '@/shared/components/ui/StatusBadge'
import ConfirmDialog from '@/shared/components/ui/ConfirmDialog'
import ExportActions from '@/shared/components/ui/ExportActions'
import ListFilters from '@/shared/components/ui/ListFilters'
import PageHeader from '@/shared/components/ui/PageHeader'
import PaginatedTable from '@/shared/components/ui/PaginatedTable'
import Tooltip from '@/shared/components/ui/Tooltip'

/**
 * Students module view: filtered listing (search, status and grade) with
 * inline expandable rows, CRUD by modal, bulk CSV upload and CSV/XLSX
 * download. All the state comes from the `useStudents` hook; here only the
 * presentation is rendered.
 *
 * @author Fanny Mayorga | @date 20-09-2026
 */

type StudentsListViewProps = ReturnType<typeof useStudents>

export default function StudentsListView(props: StudentsListViewProps) {
  const { t } = useTranslation()

  const {
    canEdit,
    canDelete,
    canImport,
    canExport,
    canViewCourses,
    search,
    setSearch,
    status,
    setStatus,
    grade,
    setGrade,
    parallel,
    setParallel,
    courses,
    parallels,
    activeFilters,
    removeFilter,
    clearFilters,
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
    openNew,
    closeForm,
    handleSaved,
    importOpen,
    openImport,
    closeImport,
    handleImported,
    pendingAction,
    requestDeactivate,
    requestReactivate,
    cancelAction,
    confirming,
    confirmAction,
    exportList,
    exportSelected,
    // Bulk actions
    selectedIds,
    toggleSelection,
    selectAll,
    clearSelection,
    bulkParallelOpen,
    bulkParallelValue,
    setBulkParallelValue,
    openBulkParallel,
    closeBulkParallel,
    confirmBulkParallel,
    bulkStatusOpen,
    bulkStatusValue,
    openBulkStatus,
    closeBulkStatus,
    confirmBulkStatus,
    bulkConfirming,
    // Detail drawer
    detailDrawerOpen,
    detailStudent,
    detailStartEdit,
    openDetailDrawer,
    closeDetailDrawer,
    toggleDetailStatus,
    handleDetailSaved,
  } = props

  const allSelected = data !== null && data.data.length > 0 && data.data.every((student: StudentListItem) => selectedIds.includes(student.id))

  const columns = [
    {
      key: 'select',
      header: (
        <Checkbox
          checked={allSelected}
          onChange={allSelected ? clearSelection : selectAll}
          aria-label={allSelected ? t('students.bulk.deselect_all') : t('students.bulk.select_all')}
        />
      ),
      render: (student: StudentListItem) => (
        <Checkbox
          checked={selectedIds.includes(student.id)}
          onChange={() => toggleSelection(student.id)}
          aria-label={t('students.bulk.select_student', { name: student.full_name })}
        />
      ),
    },
    {
      key: 'document',
      header: t('students.table.document'),
      render: (student: StudentListItem) => <>{student.document_number ?? '—'}</>,
    },
    {
      key: 'full_name',
      header: t('students.table.full_name'),
      render: (student: StudentListItem) => (
        <span className="ed-table__resalto font-medium">{student.full_name}</span>
      ),
    },
    {
      key: 'grade',
      header: t('students.table.grade'),
      render: (student: StudentListItem) => {
        const course = student.enrollments[0]?.course?.name

        return course !== undefined ? <Badge tone="teal">{course}</Badge> : <span>—</span>
      },
    },
    {
      key: 'parallel',
      header: t('students.table.parallel'),
      render: (student: StudentListItem) => {
        const parallel = student.enrollments[0]?.parallel

        return <Badge tone="sky">{parallel ? parallel : t('students.parallel_undefined') }</Badge>
      },
    },
    {
      key: 'birth_date',
      header: t('students.table.birth_date'),
      render: (student: StudentListItem) => <>{formatDate(student.birth_date)}</>,
    },
    {
      key: 'status',
      header: t('students.table.status'),
      render: (student: StudentListItem) => {
        const status = academicStatusView(student.academic_status, student.is_active)

        return <StatusBadge label={t(status.labelKey)} tone={status.tone} />
      },
    },
    {
      key: 'actions',
      header: t('students.table.actions'),
      render: (student: StudentListItem) => (
        <div className="flex items-center gap-1">
          <Tooltip label={t('students.actions.view_detail')}>
            <button
              type="button"
              onClick={() => openDetailDrawer(student.id)}
              aria-label={t('students.actions.view_detail')}
              className="ed-item-accion"
            >
              <Eye className="h-4 w-4" />
            </button>
          </Tooltip>

          {canEdit && (
            <Tooltip label={t('students.actions.edit')}>
              <button
                type="button"
                onClick={() => void openDetailDrawer(student.id, true)}
                aria-label={t('students.actions.edit')}
                className="ed-item-accion"
              >
                <Pencil className="h-4 w-4" />
              </button>
            </Tooltip>
          )}

          {student.is_active && canDelete && (
            <Tooltip label={t('students.actions.deactivate')}>
              <button
                type="button"
                onClick={() => requestDeactivate(student)}
                aria-label={t('students.actions.deactivate')}
                className="ed-item-accion ed-item-accion--peligro"
              >
                <UserX className="h-4 w-4" />
              </button>
            </Tooltip>
          )}

          {!student.is_active && canEdit && (
            <Tooltip label={t('students.actions.reactivate')}>
              <button
                type="button"
                onClick={() => requestReactivate(student)}
                aria-label={t('students.actions.reactivate')}
                className="ed-item-accion ed-item-accion--ok"
              >
                <UserCheck className="h-4 w-4" />
              </button>
            </Tooltip>
          )}
        </div>
      ),
    },
  ]

  return (
    <section className="mod-students space-y-6" aria-label={t('students.title')}>
      <PageHeader title={t('students.title')} subtitle={t('students.subtitle')}>
        {props.canCreate && (
          <Button variant="primary" onClick={openNew}>
            <Plus className="h-4 w-4" />
            {t('students.new')}
          </Button>
        )}
      </PageHeader>

      <ListFilters
        label={t('students.title')}
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder={t('students.search_placeholder')}
        actions={
          canExport || canImport ? (
            <ExportActions
              onCsv={canExport ? () => void exportList('csv') : undefined}
              onXlsx={canExport ? () => void exportList('xlsx') : undefined}
              onImport={canImport ? openImport : undefined}
              csvLabel={t('students.download_csv')}
              xlsxLabel={t('students.download_xlsx')}
              importLabel={t('students.upload')}
            />
          ) : undefined
        }
      >
        <MultiSelect
              options={[
                { value: '1', label: t('students.status_active') },
                { value: '0', label: t('students.status_inactive') },
              ]}
              value={status}
              onChange={setStatus}
              placeholder={t('students.status_all')}
              countText={(count) => t('students.selected_count', { count })}
              clearAllLabel={t('students.clear_all')}
              ariaLabel={t('students.filter_status')}
              className="sm:w-44"
            />

            {canViewCourses && courses.length > 0 && (
              <MultiSelect
                options={courses.map((course) => ({ value: String(course.id), label: course.name }))}
                value={grade}
                onChange={setGrade}
                placeholder={t('students.grade_all')}
                countText={(count) => t('students.selected_count', { count })}
                clearAllLabel={t('students.clear_all')}
                ariaLabel={t('students.filter_grade')}
                className="sm:w-52"
              />
            )}

            <MultiSelect
              options={[
                ...parallels.map((parallel) => ({ value: parallel, label: parallel })),
                { value: '__undefined__', label: t('students.parallel_undefined') },
              ]}
              value={parallel}
              onChange={setParallel}
              placeholder={t('students.parallel_all')}
              countText={(count) => t('students.selected_count', { count })}
              clearAllLabel={t('students.clear_all')}
              ariaLabel={t('students.filter_parallel')}
              className="sm:w-44"
            />
          </ListFilters>

      <section aria-label={t('students.filters_active')}>
        <ActiveFilters
          filters={activeFilters}
          onRemove={removeFilter}
          onClearAll={clearFilters}
          title={t('students.filters_active')}
          clearAllLabel={t('students.clear_all')}
          removeLabel={t('students.remove_filter')}
        />
      </section>

      <section aria-label={t('students.title')}>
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
          getRowKey={(student) => student.id}
          emptyMessage={t('students.table.empty')}
          columns={columns}
          toolbar={
            selectedIds.length > 0 ? (
              <div className="ed-toolbar__filtros">
                <div className="ed-toolbar__filtros-controls">
                  <div className="ed-toolbar__grupo">
                    <span className="text-sm text-stone-600 dark:text-stone-400 self-center">
                      {t('students.bulk.selected_count', { count: selectedIds.length })}
                    </span>
                    {canEdit && (
                      <>
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={openBulkParallel}
                          title={t('students.bulk.update_parallel')}
                        >
                          <Users className="h-4 w-4" />
                          {t('students.bulk.update_parallel')}
                        </Button>
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => openBulkStatus(true)}
                          title={t('students.bulk.activate')}
                        >
                          <UserCheck className="h-4 w-4 mr-1" />
                          {t('students.bulk.activate')}
                        </Button>
                        <Button
                          variant="danger"
                          size="sm"
                          onClick={() => openBulkStatus(false)}
                          title={t('students.bulk.deactivate')}
                        >
                          <UserX className="h-4 w-4 mr-1" />
                          {t('students.bulk.deactivate')}
                        </Button>
                      </>
                    )}
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={clearSelection}
                      title={t('students.bulk.clear_selection')}
                    >
                      <X className="h-4 w-4" />
                      {t('students.bulk.clear_selection')}
                    </Button>
                  </div>
                </div>
                {canExport && (
                  <div className="ed-toolbar__grupo sm:justify-self-end">
                    <ExportActions
                      onCsv={() => void exportSelected('csv')}
                      onXlsx={() => void exportSelected('xlsx')}
                      csvLabel={t('students.download_selection')}
                      xlsxLabel={t('students.download_selection')}
                    />
                  </div>
                )}
              </div>
            ) : undefined
          }
        />
      </section>

      <div>
        <StudentFormModal
          open={formOpen}
          student={props.editingStudent}
          onClose={closeForm}
          onSaved={handleSaved}
        />

        <StudentImportModal
          open={importOpen}
          onClose={closeImport}
          onImported={handleImported}
        />

        <ConfirmDialog
          open={pendingAction !== null}
          onClose={cancelAction}
          onConfirm={() => void confirmAction()}
          title={t(
            pendingAction?.type === 'deactivate'
              ? 'students.confirm.deactivate_title'
              : 'students.confirm.reactivate_title',
          )}
          message={t(
            pendingAction?.type === 'deactivate'
              ? 'students.confirm.deactivate_message'
              : 'students.confirm.reactivate_message',
            { name: pendingAction?.student.full_name ?? '' },
          )}
          confirmLabel={t('students.confirm.confirm')}
          cancelLabel={t('students.confirm.cancel')}
          executingLabel={t('students.confirm.executing')}
          loading={confirming}
          tone={pendingAction?.type === 'deactivate' ? 'danger' : 'primary'}
        />

        <ConfirmDialog
          open={bulkParallelOpen}
          onClose={closeBulkParallel}
          onConfirm={() => void confirmBulkParallel()}
          title={t('students.bulk.update_parallel_title')}
          message={t('students.bulk.update_parallel_message', { count: selectedIds.length })}
          confirmLabel={t('students.confirm.confirm')}
          cancelLabel={t('students.confirm.cancel')}
          executingLabel={t('students.confirm.executing')}
          loading={bulkConfirming}
          tone="primary"
        >
          <div>
            <label className="block text-sm font-medium text-stone-700 dark:text-stone-300 mb-1">
              {t('students.table.parallel')}
            </label>
            <Input
              type="text"
              value={bulkParallelValue}
              onChange={(e) => setBulkParallelValue(e.target.value)}
              placeholder={t('students.bulk.parallel_placeholder')}
            />
          </div>
        </ConfirmDialog>

        <ConfirmDialog
          open={bulkStatusOpen}
          onClose={closeBulkStatus}
          onConfirm={() => void confirmBulkStatus()}
          title={t(bulkStatusValue ? 'students.bulk.activate_title' : 'students.bulk.deactivate_title')}
          message={t(
            bulkStatusValue
              ? 'students.bulk.activate_message'
              : 'students.bulk.deactivate_message',
            { count: selectedIds.length },
          )}
          confirmLabel={t('students.confirm.confirm')}
          cancelLabel={t('students.confirm.cancel')}
          executingLabel={t('students.confirm.executing')}
          loading={bulkConfirming}
          tone={bulkStatusValue ? 'primary' : 'danger'}
        />

        <StudentDetailDrawer
          student={detailStudent}
          open={detailDrawerOpen}
          onClose={closeDetailDrawer}
          canEdit={canEdit}
          initialMode={detailStartEdit ? 'edit' : 'view'}
          onToggleStatus={canEdit ? toggleDetailStatus : undefined}
          onSavedEdit={handleDetailSaved}
        />
      </div>
    </section>
  )
}