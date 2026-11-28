import { useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import {
  Activity,
  ClipboardList,
  Download,
  FileBarChart,
  FileSpreadsheet,
  Printer,
  ShieldAlert,
  Users,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { useDashboardView } from '@/features/psychopedagogic/hooks/useDashboardView'
import Button from '@/shared/components/ui/Button'
import Checkbox from '@/shared/components/ui/Checkbox'
import EmptyState from '@/shared/components/ui/EmptyState'
import Field from '@/shared/components/ui/Field'
import Input from '@/shared/components/ui/Input'
import PaginatedTable from '@/shared/components/ui/PaginatedTable'
import Select from '@/shared/components/ui/Select'
import StatusBadge from '@/shared/components/ui/StatusBadge'
import type { EvaluationArea, Paginator, StudentSummary } from '@/types'

type TemplateId = 'general' | 'risk' | 'interventions'
type Scope = 'all' | 'alerted' | 'evaluated'
type AlertFilter = 'all' | 'alert' | 'no_alert'

interface ReportColumn {
  key: string
  label: string
  value: (student: StudentSummary) => string
  render?: (student: StudentSummary) => ReactNode
}

const TEMPLATES: { id: TemplateId; icon: LucideIcon; titleKey: string; descKey: string }[] = [
  {
    id: 'general',
    icon: ClipboardList,
    titleKey: 'reports.templates.general.title',
    descKey: 'reports.templates.general.desc',
  },
  {
    id: 'risk',
    icon: ShieldAlert,
    titleKey: 'reports.templates.risk.title',
    descKey: 'reports.templates.risk.desc',
  },
  {
    id: 'interventions',
    icon: Activity,
    titleKey: 'reports.templates.interventions.title',
    descKey: 'reports.templates.interventions.desc',
  },
]

const STEPS = ['reports.steps.template', 'reports.steps.filters', 'reports.steps.preview']

export default function ReportsPage() {
  const { t } = useTranslation()
  const { loading, error, view } = useDashboardView()
  const [step, setStep] = useState(0)
  const [template, setTemplate] = useState<TemplateId>('general')
  const [scope, setScope] = useState<Scope>('all')
  const [area, setArea] = useState<EvaluationArea | ''>('')
  const [alertFilter, setAlertFilter] = useState<AlertFilter>('all')
  const [includeScores, setIncludeScores] = useState(true)
  const [includeSessions, setIncludeSessions] = useState(false)
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState(10)

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedSearch(search), 300)

    return () => window.clearTimeout(timer)
  }, [search])

  const rows = useMemo(() => {
    const term = debouncedSearch.trim().toLowerCase()

    return view.rows.filter((student) => {
      const matchesTerm =
        term === '' ||
        student.full_name.toLowerCase().includes(term) ||
        (student.document_number ?? '').toLowerCase().includes(term)
      const matchesScope =
        scope === 'all' ||
        (scope === 'alerted' ? student.alerted : student.last_area !== null)
      const matchesArea = area === '' || student.last_area === area
      const matchesAlert =
        alertFilter === 'all' || (alertFilter === 'alert' ? student.alerted : !student.alerted)

      return matchesTerm && matchesScope && matchesArea && matchesAlert
    })
  }, [view.rows, debouncedSearch, scope, area, alertFilter])

  const columns = useMemo<ReportColumn[]>(() => {
    const result: ReportColumn[] = [
      {
        key: 'name',
        label: t('reports.preview.name'),
        value: (student) => student.full_name,
      },
      {
        key: 'document',
        label: t('reports.preview.document'),
        value: (student) => student.document_number ?? '-',
      },
      {
        key: 'area',
        label: t('reports.preview.area'),
        value: (student) => student.area_label ?? '-',
        render: (student) => (
          <StatusBadge
            tone={student.alerted && student.last_area !== null ? 'rose' : 'emerald'}
            label={student.area_label ?? t('dashboard.no_alert')}
          />
        ),
      },
    ]

    if (includeScores || template === 'risk') {
      result.push({
        key: 'score',
        label: t('reports.preview.score'),
        value: (student) => `${student.score}%`,
        render: (student) => (
          <span className="ed-report__score">{student.score}%</span>
        ),
      })
    }

    if (includeSessions || template === 'interventions') {
      result.push({
        key: 'sessions',
        label: t('reports.preview.sessions'),
        value: (student) => String(student.pending_sessions),
      })
    }

    return result
  }, [t, includeScores, includeSessions, template])

  const totalPages = Math.max(1, Math.ceil(rows.length / limit))
  const currentPage = Math.min(page, totalPages)
  const from = rows.length === 0 ? null : (currentPage - 1) * limit + 1
  const to = rows.length === 0 ? null : Math.min(currentPage * limit, rows.length)
  const paginator: Paginator<StudentSummary> = {
    current_page: currentPage,
    data: rows.slice((currentPage - 1) * limit, currentPage * limit),
    first_page_url: null,
    from,
    last_page: totalPages,
    last_page_url: null,
    next_page_url: null,
    prev_page_url: null,
    path: '/',
    per_page: limit,
    to,
    total: rows.length,
  }

  const averageScore =
    rows.length === 0 ? 0 : Math.round(rows.reduce((sum, student) => sum + student.score, 0) / rows.length)
  const alerts = rows.filter((student) => student.alerted).length

  const exportCsv = (): void => {
    const escape = (value: string): string => `"${value.replaceAll('"', '""')}"`
    const lines = [
      columns.map((column) => escape(column.label)).join(','),
      ...rows.map((student) => columns.map((column) => escape(column.value(student))).join(',')),
    ]
    const blob = new Blob([`\uFEFF${lines.join('\r\n')}`], {
      type: 'text/csv;charset=utf-8',
    })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')

    link.href = url
    link.download = `edusense-${template}.csv`
    link.click()
    URL.revokeObjectURL(url)
  }

  return (
    <section className="space-y-6" aria-label={t('reports.title')}>
      <div className="ed-page__encabezado">
        <div>
          <h1 className="ed-page__title">{t('reports.title')}</h1>
          <p className="ed-page__subtitle">{t('reports.subtitle')}</p>
        </div>
        <div className="ed-dash__acciones">
          <Button
            type="button"
            variant="secondary"
            onClick={() => setStep((current) => Math.max(0, current - 1))}
            disabled={step === 0}
          >
            {t('reports.actions.back')}
          </Button>
          <Button
            type="button"
            onClick={() => setStep((current) => Math.min(STEPS.length - 1, current + 1))}
            disabled={step === STEPS.length - 1}
          >
            {t('reports.actions.next')}
          </Button>
        </div>
      </div>

      {error !== null && <div className="ed-banner ed-banner--error">{error}</div>}

      <ol className="ed-report__steps" aria-label={t('reports.steps.label')}>
        {STEPS.map((label, index) => (
          <li key={label}>
            <button
              type="button"
              className={`ed-report__step${step === index ? ' ed-report__step--activo' : ''}`}
              onClick={() => setStep(index)}
              aria-current={step === index ? 'step' : undefined}
            >
              <span className="ed-report__step-num">{index + 1}</span>
              {t(label)}
            </button>
          </li>
        ))}
      </ol>

      {step === 0 && (
        <div className="ed-card ed-report__form">
          <div>
            <h2 className="ed-dash__panel-title">{t('reports.templates.title')}</h2>
            <p className="ed-dash__panel-subtitle">{t('reports.templates.subtitle')}</p>
          </div>

          <div className="ed-report__templates">
            {TEMPLATES.map((item) => {
              const Icon = item.icon

              return (
                <button
                  key={item.id}
                  type="button"
                  className={`ed-report__template${
                    template === item.id ? ' ed-report__template--activo' : ''
                  }`}
                  onClick={() => setTemplate(item.id)}
                  aria-pressed={template === item.id}
                >
                  <span className="ed-report__template-icono">
                    <Icon className="h-5 w-5" />
                  </span>
                  <span className="ed-report__template-title">{t(item.titleKey)}</span>
                  <span className="ed-report__template-desc">{t(item.descKey)}</span>
                </button>
              )
            })}
          </div>

          <div className="ed-report__grid">
            <Field label={t('reports.filters.scope')} hint={t('reports.filters.scope_hint')}>
              <Select
                value={scope}
                onChange={(event) => setScope(event.target.value as Scope)}
              >
                <option value="all">{t('reports.filters.all_students')}</option>
                <option value="evaluated">{t('reports.filters.evaluated')}</option>
                <option value="alerted">{t('reports.filters.alerted')}</option>
              </Select>
            </Field>
          </div>
        </div>
      )}

      {step === 1 && (
        <div className="ed-card ed-report__form">
          <div>
            <h2 className="ed-dash__panel-title">{t('reports.filters.title')}</h2>
            <p className="ed-dash__panel-subtitle">{t('reports.filters.subtitle')}</p>
          </div>

          <div className="ed-report__grid">
            <Field label={t('reports.filters.search')}>
              <Input
                type="search"
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value)
                  setPage(1)
                }}
                placeholder={t('reports.filters.search_placeholder')}
              />
            </Field>

            <Field label={t('reports.filters.area')}>
              <Select
                value={area}
                onChange={(event) => {
                  setArea(event.target.value as EvaluationArea | '')
                  setPage(1)
                }}
              >
                <option value="">{t('dashboard.filters.all_areas')}</option>
                {view.areaSeries.map((item) => (
                  <option key={item.area} value={item.area}>
                    {item.label}
                  </option>
                ))}
              </Select>
            </Field>

            <Field label={t('reports.filters.status')}>
              <Select
                value={alertFilter}
                onChange={(event) => {
                  setAlertFilter(event.target.value as AlertFilter)
                  setPage(1)
                }}
              >
                <option value="all">{t('dashboard.filters.all_status')}</option>
                <option value="alert">{t('dashboard.filters.with_alert')}</option>
                <option value="no_alert">{t('dashboard.filters.no_alert')}</option>
              </Select>
            </Field>
          </div>

          <div className="ed-report__checks">
            <Checkbox
              label={t('reports.filters.include_scores')}
              checked={includeScores}
              onChange={(event) => setIncludeScores(event.target.checked)}
            />
            <Checkbox
              label={t('reports.filters.include_sessions')}
              checked={includeSessions}
              onChange={(event) => setIncludeSessions(event.target.checked)}
            />
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="space-y-4">
          <div className="ed-report__summary">
            <div className="ed-report__summary-item">
              <Users className="h-4 w-4" />
              <span className="ed-report__summary-value">{rows.length}</span>
              <span className="ed-report__summary-label">{t('reports.summary.students')}</span>
            </div>
            <div className="ed-report__summary-item">
              <ShieldAlert className="h-4 w-4" />
              <span className="ed-report__summary-value">{alerts}</span>
              <span className="ed-report__summary-label">{t('reports.summary.alerts')}</span>
            </div>
            <div className="ed-report__summary-item">
              <Activity className="h-4 w-4" />
              <span className="ed-report__summary-value">{averageScore}%</span>
              <span className="ed-report__summary-label">{t('reports.summary.average')}</span>
            </div>
            <div className="ed-report__summary-item">
              <FileBarChart className="h-4 w-4" />
              <span className="ed-report__summary-value">
                {t(`reports.templates.${template}.title`)}
              </span>
              <span className="ed-report__summary-label">{t('reports.summary.template')}</span>
            </div>
          </div>

          {rows.length === 0 && !loading ? (
            <div className="ed-card">
              <EmptyState
                title={t('reports.preview.empty')}
                description={t('reports.preview.empty_desc')}
                icon={FileSpreadsheet}
                actionLabel={t('reports.actions.back')}
                onAction={() => setStep(1)}
              />
            </div>
          ) : (
            <PaginatedTable
              data={paginator}
              loading={loading}
              error={error}
              page={currentPage}
              totalPages={totalPages}
              onChange={setPage}
              limit={limit}
              onChangeLimit={(value) => {
                setLimit(value)
                setPage(1)
              }}
              total={rows.length}
              from={from}
              to={to}
              columns={columns.map((column) => ({
                key: column.key,
                header: column.label,
                render: column.render,
              }))}
              getRowKey={(student) => student.id}
              emptyMessage={t('reports.preview.empty')}
            />
          )}

          <div className="ed-report__actions">
            <Button type="button" onClick={exportCsv} disabled={rows.length === 0}>
              <Download className="h-4 w-4" />
              {t('reports.actions.export')}
            </Button>
            <Button
              type="button"
              variant="secondary"
              onClick={() => window.print()}
              disabled={rows.length === 0}
            >
              <Printer className="h-4 w-4" />
              {t('reports.actions.print')}
            </Button>
          </div>
        </div>
      )}
    </section>
  )
}
