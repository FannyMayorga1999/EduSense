import { useTranslation } from 'react-i18next'
import { CalendarClock, Plus, Save, Trash2, X } from 'lucide-react'
import { useSchoolDays } from '@/features/academic/features/periods/hooks/useSchoolDays'
import type { AcademicPeriod, SchoolDayType, YearStructure } from '@/types'
import Button from '@/shared/components/ui/Button'
import Badge from '@/shared/components/ui/Badge'
import Field from '@/shared/components/ui/Field'
import Input from '@/shared/components/ui/Input'
import Select from '@/shared/components/ui/Select'
import Checkbox from '@/shared/components/ui/Checkbox'
import Modal from '@/shared/components/ui/Modal'
import ConfirmDialog from '@/shared/components/ui/ConfirmDialog'
import Calendar from '@/shared/components/ui/Calendar'

/**
 * School-day calendar panel of the "/periods" page: month view with the
 * dates marked as school day / holiday / special, single-date modal
 * (register, reclassify, delete), mass generation by range and weekday, and
 * the counts of the year per sub-period.
 *
 * @author Fanny Mayorga | @date 07-10-2026
 */

interface CalendarPanelProps {
  term: YearStructure['term'] | null
  roots: AcademicPeriod[]
  reloadKey: number
}

const TYPES: SchoolDayType[] = ['school_day', 'holiday', 'special']

export default function CalendarPanel({ term, roots, reloadKey }: CalendarPanelProps) {
  const { t, i18n } = useTranslation()
  const locale = i18n.language

  const school = useSchoolDays(term, reloadKey)
  const {
    canManage,
    month,
    setMonth,
    marks,
    summary,
    loading,
    error,
    openDay,
    dayOpen,
    editingDay,
    selectedDate,
    dayForm,
    dayErrors,
    saving,
    closeDay,
    updateDayField,
    submitDay,
    deletingDay,
    requestDeleteDay,
    cancelDeleteDay,
    confirmingDelete,
    confirmDeleteDay,
    genOpen,
    gen,
    genErrors,
    generating,
    openGenerate,
    closeGenerate,
    updateGenerate,
    toggleWeekday,
    submitGenerate,
  } = school

  const flatPeriods = roots.flatMap((root) => [root, ...(root.children ?? [])])
  const weekdayLabels = Array.from({ length: 7 }, (_, index) =>
    new Intl.DateTimeFormat(locale, { weekday: 'short' }).format(new Date(2024, 0, 1 + index)),
  )
  const selectedLabel =
    selectedDate === null
      ? ''
      : new Intl.DateTimeFormat(locale, { dateStyle: 'full' }).format(
          new Date(`${selectedDate}T00:00:00`),
        )

  if (term === null) {
    return (
      <div className="ed-card">
        <p className="ed-vacio">{t('subperiods.no_terms')}</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {error !== null && <div className="ed-banner ed-banner--error">{error}</div>}

      <div className="ed-card">
        <div className="ed-toolbar">
          <div className="ed-calendario-legend" aria-label={t('calendar.legend')}>
            <Badge tone="teal">
              {t('calendar.school_day')}: {summary?.totals.school_day ?? 0}
            </Badge>
            <Badge tone="rose">
              {t('calendar.holiday')}: {summary?.totals.holiday ?? 0}
            </Badge>
            <Badge tone="amber">
              {t('calendar.special')}: {summary?.totals.special ?? 0}
            </Badge>
          </div>

          {canManage && (
            <div className="ed-toolbar__acciones">
              <Button size="sm" onClick={openGenerate}>
                <CalendarClock className="h-4 w-4" />
                {t('calendar.generate_title')}
              </Button>
            </div>
          )}
        </div>

        <p className="ed-pista px-4 pt-4">{t('calendar.subtitle')}</p>

        <div className="grid gap-4 p-4 pt-2 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]">
          <Calendar
            month={month}
            onMonthChange={setMonth}
            marks={marks.map((mark) => ({
              date: mark.date.slice(0, 10),
              type: mark.type,
              description: mark.description,
            }))}
            selected={selectedDate}
            loading={loading}
            onSelect={canManage ? openDay : undefined}
          />

          <div className="space-y-3">
            <p className="ed-pista">{canManage ? t('calendar.select_date') : ''}</p>

            <div className="ed-calendario-conteos overflow-x-auto">
              <table className="ed-table">
                <thead className="ed-table__thead">
                  <tr>
                    <th scope="col" className="ed-table__th">{t('calendar.counts_by_period')}</th>
                    <th scope="col" className="ed-table__th">{t('calendar.school_day')}</th>
                    <th scope="col" className="ed-table__th">{t('calendar.holiday')}</th>
                    <th scope="col" className="ed-table__th">{t('calendar.special')}</th>
                  </tr>
                </thead>
                <tbody>
                  {(summary?.periods.length ?? 0) === 0 ? (
                    <tr>
                      <td colSpan={4} className="ed-vacio">
                        {t('subperiods.table.empty')}
                      </td>
                    </tr>
                  ) : (
                    (summary?.periods ?? []).map((period) => (
                      <tr key={period.id} className="ed-table__row">
                        <td className="ed-table__td">
                          <span className={period.parent_id === null ? 'ed-table__resalto' : ''}>
                            {period.parent_id !== null && <span aria-hidden="true">└ </span>}
                            {period.name}
                          </span>
                        </td>
                        <td className="ed-table__td">{period.counts.school_day}</td>
                        <td className="ed-table__td">{period.counts.holiday}</td>
                        <td className="ed-table__td">{period.counts.special}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {summary !== null && (
              <p className="ed-toolbar__info">{t('calendar.totals')}</p>
            )}
          </div>
        </div>
      </div>

      <Modal
        open={dayOpen}
        onClose={closeDay}
        title={t(editingDay !== null ? 'calendar.edit_day' : 'calendar.new_day')}
        as="form"
        onSubmit={submitDay}
        footer={
          <div className="ed-acciones ed-acciones--simple">
            <Button variant="secondary" type="button" onClick={closeDay} className="ed-acciones__ancho">
              <X className="h-4 w-4" />
              {t('calendar.cancel')}
            </Button>
            <Button type="submit" loading={saving} className="ed-acciones__ancho">
              <Save className="h-4 w-4" />
              {saving ? t('calendar.saving') : t('calendar.save')}
            </Button>
          </div>
        }
      >
        <p className="ed-pista">{selectedLabel}</p>

        <div className="ed-malla ed-malla--dos">
          <Field label={t('calendar.type')} htmlFor="day_type" error={dayErrors.type}>
            <Select
              id="day_type"
              value={dayForm?.type ?? 'school_day'}
              onChange={(event) => updateDayField('type', event.target.value)}
            >
              {TYPES.map((type) => (
                <option key={type} value={type}>
                  {t(`calendar.${type}`)}
                </option>
              ))}
            </Select>
          </Field>

          <Field
            label={t('calendar.period')}
            htmlFor="day_period"
            hint={editingDay !== null ? t('calendar.period_fixed') : undefined}
            error={dayErrors.period_id}
          >
            <Select
              id="day_period"
              value={dayForm?.period_id ?? ''}
              disabled={editingDay !== null}
              onChange={(event) =>
                updateDayField('period_id', event.target.value === '' ? null : Number(event.target.value))
              }
            >
              <option value="">{t('calendar.no_period')}</option>
              {flatPeriods.map((period) => (
                <option key={period.id} value={period.id}>
                  {period.parent_id === null ? period.name : `— ${period.name}`}
                </option>
              ))}
            </Select>
          </Field>
        </div>

        <Field label={t('calendar.description')} htmlFor="day_description" error={dayErrors.description}>
          <Input
            id="day_description"
            value={dayForm?.description ?? ''}
            maxLength={255}
            onChange={(event) => updateDayField('description', event.target.value)}
          />
        </Field>

        {editingDay !== null && canManage && (
          <div className="pt-2">
            <Button
              type="button"
              variant="danger"
              size="sm"
              onClick={() => requestDeleteDay(editingDay)}
            >
              <Trash2 className="h-4 w-4" />
              {t('calendar.confirm.confirm')}
            </Button>
          </div>
        )}
      </Modal>

      <Modal
        open={genOpen}
        onClose={closeGenerate}
        title={t('calendar.generate_title')}
        as="form"
        onSubmit={submitGenerate}
        footer={
          <div className="ed-acciones ed-acciones--simple">
            <Button variant="secondary" type="button" onClick={closeGenerate} className="ed-acciones__ancho">
              <X className="h-4 w-4" />
              {t('calendar.cancel')}
            </Button>
            <Button type="submit" loading={generating} className="ed-acciones__ancho">
              <Plus className="h-4 w-4" />
              {generating ? t('calendar.saving') : t('calendar.generate')}
            </Button>
          </div>
        }
      >
        <p className="ed-pista">{t('calendar.generate_help')}</p>

        <div className="ed-malla ed-malla--dos">
          <Field label={t('calendar.start_date')} htmlFor="gen_start" error={genErrors.start_date}>
            <Input
              id="gen_start"
              type="date"
              value={gen.start_date}
              onChange={(event) => updateGenerate('start_date', event.target.value)}
            />
          </Field>

          <Field label={t('calendar.end_date')} htmlFor="gen_end" error={genErrors.end_date}>
            <Input
              id="gen_end"
              type="date"
              value={gen.end_date}
              onChange={(event) => updateGenerate('end_date', event.target.value)}
            />
          </Field>
        </div>

        <Field label={t('calendar.weekdays')} error={genErrors.weekdays}>
          <div className="flex flex-wrap gap-3">
            {weekdayLabels.map((label, index) => {
              const weekday = index + 1

              return (
                <Checkbox
                  key={weekday}
                  label={label}
                  checked={gen.weekdays.includes(weekday)}
                  onChange={() => toggleWeekday(weekday)}
                />
              )
            })}
          </div>
        </Field>
      </Modal>

      <ConfirmDialog
        open={deletingDay !== null}
        onClose={cancelDeleteDay}
        onConfirm={() => void confirmDeleteDay()}
        title={t('calendar.confirm.delete_title')}
        message={t('calendar.confirm.delete_message', { date: deletingDay?.date.slice(0, 10) ?? '' })}
        confirmLabel={t('calendar.confirm.confirm')}
        cancelLabel={t('calendar.confirm.cancel')}
        executingLabel={t('calendar.saving')}
        loading={confirmingDelete}
      />
    </div>
  )
}
