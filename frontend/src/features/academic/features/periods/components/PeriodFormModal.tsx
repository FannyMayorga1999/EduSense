import { useTranslation } from 'react-i18next'
import { Save, X } from 'lucide-react'
import type { PeriodFormState } from '@/features/academic/features/periods/hooks/usePeriods'
import type { AcademicPeriod, PeriodType, YearStructure } from '@/types'
import Button from '@/shared/components/ui/Button'
import Field from '@/shared/components/ui/Field'
import Input from '@/shared/components/ui/Input'
import Modal from '@/shared/components/ui/Modal'
import Checkbox from '@/shared/components/ui/Checkbox'
import Select from '@/shared/components/ui/Select'

/**
 * Create/edit modal of an academic sub-period: type (quimester/trimester or
 * partial), parent period, name, sequence, date range and weight. The date
 * inputs are constrained to the academic year (or parent) bounds; the
 * cross-field validation lives in the `usePeriods` hook.
 *
 * @author Fanny Mayorga | @date 07-10-2026
 */

interface PeriodFormModalProps {
  open: boolean
  editing: AcademicPeriod | null
  form: PeriodFormState | null
  fieldErrors: Record<string, string>
  submitting: boolean
  roots: AcademicPeriod[]
  term: YearStructure['term'] | null
  onClose: () => void
  onChange: (field: keyof PeriodFormState, value: string | boolean | number | null) => void
  onSubmit: (event: React.FormEvent) => void
}

const TYPES: PeriodType[] = ['quimester', 'trimester', 'partial']

export default function PeriodFormModal({
  open,
  editing,
  form,
  fieldErrors,
  submitting,
  roots,
  term,
  onClose,
  onChange,
  onSubmit,
}: PeriodFormModalProps) {
  const { t } = useTranslation()

  if (form === null) {
    return null
  }

  const parent = form.parent_id === null ? null : (roots.find((root) => root.id === form.parent_id) ?? null)
  const rangeStart = (parent?.start_date ?? term?.start_date ?? '').slice(0, 10)
  const rangeEnd = (parent?.end_date ?? term?.end_date ?? '').slice(0, 10)
  const partials = parent?.children ?? []

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={t(editing !== null ? 'subperiods.form.title_edit' : 'subperiods.form.title_create')}
      size="wide"
      as="form"
      onSubmit={onSubmit}
      footer={
        <div className="ed-acciones ed-acciones--simple">
          <Button variant="secondary" type="button" onClick={onClose} className="ed-acciones__ancho">
            <X className="h-4 w-4" />
            {t('subperiods.confirm.cancel')}
          </Button>
          <Button type="submit" loading={submitting} className="ed-acciones__ancho">
            <Save className="h-4 w-4" />
            {submitting ? t('subperiods.form.saving') : t('subperiods.form.save')}
          </Button>
        </div>
      }
    >
      <div className="ed-malla ed-malla--dos">
        <Field label={t('subperiods.form.type')} htmlFor="period_type" error={fieldErrors.type}>
          <Select
            id="period_type"
            value={form.type}
            onChange={(event) => onChange('type', event.target.value)}
          >
            {TYPES.map((type) => (
              <option key={type} value={type}>
                {t(`subperiods.type.${type}`)}
              </option>
            ))}
          </Select>
        </Field>

        {form.type === 'partial' ? (
          <Field
            label={t('subperiods.form.parent')}
            htmlFor="period_parent"
            hint={t('subperiods.form.parent_help')}
            error={fieldErrors.parent_id}
          >
            <Select
              id="period_parent"
              value={form.parent_id ?? ''}
              onChange={(event) =>
                onChange('parent_id', event.target.value === '' ? null : Number(event.target.value))
              }
            >
              <option value="">{t('subperiods.form.parent_placeholder')}</option>
              {roots.map((root) => (
                <option key={root.id} value={root.id}>
                  {root.name}
                </option>
              ))}
            </Select>
          </Field>
        ) : (
          <Field label={t('subperiods.form.parent')} hint={t('subperiods.form.root_hint')}>
            <p className="ed-pista">{t('subperiods.form.root_none')}</p>
          </Field>
        )}
      </div>

      <div className="ed-malla ed-malla--dos">
        <Field label={t('subperiods.form.name')} htmlFor="period_name" error={fieldErrors.name}>
          <Input
            id="period_name"
            value={form.name}
            maxLength={100}
            onChange={(event) => onChange('name', event.target.value)}
          />
        </Field>

        <Field
          label={t('subperiods.form.sequence')}
          htmlFor="period_sequence"
          error={fieldErrors.sequence}
        >
          <Input
            id="period_sequence"
            type="number"
            min={0}
            step={1}
            value={form.sequence}
            onChange={(event) => onChange('sequence', event.target.value)}
          />
        </Field>
      </div>

      <div className="ed-malla ed-malla--dos">
        <Field label={t('subperiods.form.start_date')} htmlFor="period_start" error={fieldErrors.start_date}>
          <Input
            id="period_start"
            type="date"
            value={form.start_date}
            min={rangeStart}
            max={rangeEnd}
            onChange={(event) => onChange('start_date', event.target.value)}
          />
        </Field>

        <Field label={t('subperiods.form.end_date')} htmlFor="period_end" error={fieldErrors.end_date}>
          <Input
            id="period_end"
            type="date"
            value={form.end_date}
            min={rangeStart}
            max={rangeEnd}
            onChange={(event) => onChange('end_date', event.target.value)}
          />
        </Field>
      </div>

      <div className="ed-malla ed-malla--dos">
        <Field
          label={t('subperiods.form.weight')}
          htmlFor="period_weight"
          hint={t('subperiods.form.weight_hint')}
          error={fieldErrors.weight}
        >
          <Input
            id="period_weight"
            type="number"
            min={0}
            max={100}
            step="0.01"
            value={form.weight}
            onChange={(event) => onChange('weight', event.target.value)}
          />
        </Field>

        <div className="flex items-center">
          <Checkbox
            id="period_active"
            label={t('subperiods.form.is_active')}
            checked={form.is_active}
            onChange={(event) => onChange('is_active', event.target.checked)}
          />
        </div>
      </div>

      {form.type === 'partial' && parent !== null && partials.length > 0 && (
        <p className="ed-pista">{t('subperiods.form.siblings_hint', { count: partials.length })}</p>
      )}
    </Modal>
  )
}
