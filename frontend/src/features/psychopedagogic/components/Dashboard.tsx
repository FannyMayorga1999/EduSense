import { useEffect, useMemo, useState } from 'react'
import type { LucideIcon } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import {
  Activity,
  AlertTriangle,
  Bell,
  CalendarCheck2,
  ClipboardCheck,
  FileBarChart,
  FileText,
  RefreshCw,
  Users,
} from 'lucide-react'
import KpiCard from '@/features/psychopedagogic/components/KpiCard'
import { useDashboardView } from '@/features/psychopedagogic/hooks/useDashboardView'
import Button from '@/shared/components/ui/Button'
import EmptyState from '@/shared/components/ui/EmptyState'
import ListFilters from '@/shared/components/ui/ListFilters'
import PaginatedTable from '@/shared/components/ui/PaginatedTable'
import Select from '@/shared/components/ui/Select'
import SkeletonCard from '@/shared/components/ui/SkeletonCard'
import Sparkline from '@/shared/components/ui/Sparkline'
import StatusBadge from '@/shared/components/ui/StatusBadge'
import type { EvaluationArea, Paginator, StudentSummary } from '@/types'

const AREA_TONE: Record<EvaluationArea, 'rose' | 'amber' | 'sky' | 'violet'> = {
  attention: 'rose',
  reading_writing: 'amber',
  math: 'sky',
  motor: 'violet',
}

const AREA_BAR: Record<EvaluationArea, string> = {
  attention: 'var(--danger)',
  reading_writing: 'var(--warning)',
  math: 'var(--info)',
  motor: 'var(--violet)',
}

export default function Dashboard() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { loading, error, processing, runDemo, openStudent, view } = useDashboardView()
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [area, setArea] = useState<EvaluationArea | ''>('')
  const [alertFilter, setAlertFilter] = useState<'all' | 'alert' | 'no_alert'>('all')
  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState(8)

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedSearch(search), 300)

    return () => window.clearTimeout(timer)
  }, [search])

  const filteredRows = useMemo(() => {
    const term = debouncedSearch.trim().toLowerCase()

    return view.rows.filter((student) => {
      const matchesTerm =
        term === '' ||
        student.full_name.toLowerCase().includes(term) ||
        (student.document_number ?? '').toLowerCase().includes(term)
      const matchesArea = area === '' || student.last_area === area
      const matchesAlert =
        alertFilter === 'all' || (alertFilter === 'alert' ? student.alerted : !student.alerted)

      return matchesTerm && matchesArea && matchesAlert
    })
  }, [view.rows, debouncedSearch, area, alertFilter])

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / limit))
  const currentPage = Math.min(page, totalPages)
  const from = filteredRows.length === 0 ? null : (currentPage - 1) * limit + 1
  const to = filteredRows.length === 0 ? null : Math.min(currentPage * limit, filteredRows.length)
  const paginator: Paginator<StudentSummary> = {
    current_page: currentPage,
    data: filteredRows.slice((currentPage - 1) * limit, currentPage * limit),
    first_page_url: null,
    from,
    last_page: totalPages,
    last_page_url: null,
    next_page_url: null,
    prev_page_url: null,
    path: '/',
    per_page: limit,
    to,
    total: filteredRows.length,
  }

  const kpis: {
    id: string
    title: string
    value: string | number
    icon: LucideIcon
    accent: string
    hint?: string
    delta?: string
    deltaPositive?: boolean
    chart?: boolean
  }[] = [
    {
      id: 'evaluated',
      title: t('dashboard.total_surveys'),
      value: view.evaluated,
      icon: Users,
      accent: 'bg-primary-500',
      hint: `${view.totalStudents} ${t('dashboard.kpi.students_total')}`,
    },
    {
      id: 'alerts',
      title: t('dashboard.active_alerts'),
      value: view.alerts,
      icon: AlertTriangle,
      accent: 'bg-rose-500',
      delta: view.topArea !== null ? `${t('dashboard.kpi.top_area')}: ${view.topArea.label}` : undefined,
      deltaPositive: false,
    },
    {
      id: 'sessions',
      title: t('dashboard.upcoming_activities'),
      value: view.sessions,
      icon: CalendarCheck2,
      accent: 'bg-emerald-500',
    },
    {
      id: 'average',
      title: t('dashboard.kpi.average'),
      value: `${view.averageScore}%`,
      icon: Activity,
      accent: 'bg-sky-500',
      chart: true,
    },
    {
      id: 'coverage',
      title: t('dashboard.kpi.coverage'),
      value: `${view.coverage}%`,
      icon: ClipboardCheck,
      accent: 'bg-violet-500',
      hint: `${view.evaluated}/${view.totalStudents}`,
    },
  ]

  const hasAreaData = view.areaSeries.some((item) => item.count > 0)
  const filtersActive = search !== '' || area !== '' || alertFilter !== 'all'
  const columns = [
    { key: 'name', header: t('dashboard.table.name') },
    {
      key: 'grade',
      header: t('dashboard.table.grade'),
      render: (student: StudentSummary) => student.grade ?? student.document_number ?? '—',
    },
    {
      key: 'alert',
      header: t('dashboard.table.alert'),
      render: (student: StudentSummary) => (
        <StatusBadge
          tone={student.alerted && student.last_area !== null ? AREA_TONE[student.last_area] : 'emerald'}
          label={
            student.alerted && student.area_label !== null
              ? student.area_label
              : t('dashboard.no_alert')
          }
        />
      ),
    },
    {
      key: 'progress',
      header: t('dashboard.table.progress'),
      render: (student: StudentSummary) => (
        <div className="ed-dash__fila">
          <div className="ed-dash__progreso">
            <div
              className={`ed-dash__progreso-barra ${
                student.alerted ? 'bg-rose-500' : 'bg-emerald-500'
              }`}
              style={{ width: `${student.score}%` }}
            />
          </div>
          <span className="ed-dash__progreso-valor">{student.score}%</span>
        </div>
      ),
    },
    {
      key: 'actions',
      header: t('dashboard.table.actions'),
      render: (student: StudentSummary) => (
        <button type="button" onClick={() => openStudent(student)} className="ed-accion-texto">
          <FileText className="h-3.5 w-3.5" />
          {t('dashboard.view_file')}
        </button>
      ),
    },
  ]

  return (
    <section className="space-y-6" aria-label={t('dashboard.title')}>
      <div className="ed-page__encabezado">
        <div>
          <h1 className="ed-page__title">{t('dashboard.title')}</h1>
          <p className="ed-page__subtitle">{t('dashboard.subtitle')}</p>
        </div>

        <div className="ed-dash__acciones">
          <Button type="button" variant="secondary" onClick={() => navigate('/reports')}>
            <FileBarChart className="h-4 w-4" />
            {t('dashboard.reports')}
          </Button>
          <Button
            type="button"
            onClick={() => void runDemo()}
            disabled={processing || loading}
            loading={processing}
          >
            {processing ? (
              t('dashboard.processing')
            ) : (
              <>
                <RefreshCw className="h-4 w-4" />
                {t('dashboard.demo')}
              </>
            )}
          </Button>
          <div className="ed-dash__campana" aria-label={t('dashboard.notifications')}>
            <Bell className="h-5 w-5" />
            {view.activity.length > 0 && (
              <span className="ed-dash__campana-badge">{view.activity.length}</span>
            )}
          </div>
        </div>
      </div>

      <div className="ed-dash__noif" aria-live="polite">
        {view.activity.map((notification) => (
          <div
            key={notification.id}
            className={`ed-dash__noif-item ${
              notification.type === 'alerta'
                ? 'ed-dash__noif-item--alerta'
                : 'ed-dash__noif-item--info'
            }`}
          >
            <div className="ed-dash__noif-fila">
              {notification.type === 'alerta' ? (
                <AlertTriangle className="ed-dash__noif-icono" />
              ) : (
                <Bell className="ed-dash__noif-icono" />
              )}
              <div className="ed-dash__noif-contenido">
                <p className="ed-dash__noif-titulo">{notification.title}</p>
                <p className="ed-dash__noif-mensaje">{notification.message}</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      {error !== null && <div className="ed-banner ed-banner--error">{error}</div>}

      <div className="ed-grid-12">
        <div className="ed-grid-12__kpis ed-dash__kpis">
          {loading
            ? Array.from({ length: 5 }).map((_, index) => <SkeletonCard key={index} />)
            : kpis.map((kpi) => (
                <KpiCard
                  key={kpi.id}
                  title={kpi.title}
                  value={kpi.value}
                  icon={kpi.icon}
                  accent={kpi.accent}
                  hint={kpi.hint}
                  delta={kpi.delta}
                  deltaPositive={kpi.deltaPositive}
                >
                  {kpi.chart === true && <Sparkline values={view.sparkline} tone="primary" />}
                </KpiCard>
              ))}
        </div>

        <div className="ed-grid-12__main ed-card ed-dash__panel">
          <div className="ed-dash__panel-head">
            <div>
              <h2 className="ed-dash__panel-title">{t('dashboard.chart.title')}</h2>
              <p className="ed-dash__panel-subtitle">{t('dashboard.chart.subtitle')}</p>
            </div>
            {area !== '' && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  setArea('')
                  setPage(1)
                }}
              >
                {t('dashboard.filters.clear')}
              </Button>
            )}
          </div>

          {loading ? (
            <div className="space-y-3">
              {Array.from({ length: 4 }).map((_, index) => (
                <div key={index} className="ed-skeleton h-10 w-full" />
              ))}
            </div>
          ) : !hasAreaData ? (
            <EmptyState
              title={t('dashboard.chart.empty')}
              description={t('dashboard.chart.empty_desc')}
              actionLabel={t('dashboard.chart.action')}
              onAction={() => navigate('/students')}
            />
          ) : (
            <div className="ed-risk">
              {view.areaSeries.map((item) => (
                <button
                  key={item.area}
                  type="button"
                  onClick={() => {
                    setArea((current) => (current === item.area ? '' : item.area))
                    setPage(1)
                  }}
                  aria-pressed={area === item.area}
                  className={`ed-risk__item${area === item.area ? ' ed-risk__item--activo' : ''}`}
                >
                  <span className="ed-risk__head">
                    <span className="ed-risk__label">{item.label}</span>
                    <span className="ed-risk__count">{item.count}</span>
                  </span>
                  <span className="ed-risk__track">
                    <span
                      className="ed-risk__bar"
                      style={{
                        width: `${Math.min(100, item.score)}%`,
                        backgroundColor: AREA_BAR[item.area],
                      }}
                    />
                  </span>
                  <span className="ed-risk__meta">{item.score}%</span>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="ed-grid-12__side ed-card ed-dash__panel">
          <div className="ed-dash__panel-head">
            <div>
              <h2 className="ed-dash__panel-title">{t('dashboard.activity.title')}</h2>
              <p className="ed-dash__panel-subtitle">{t('dashboard.activity.subtitle')}</p>
            </div>
          </div>

          {view.activity.length === 0 ? (
            <EmptyState
              title={t('dashboard.activity.empty')}
              description={t('dashboard.activity.empty_desc')}
              icon={Bell}
            />
          ) : (
            <ul className="ed-activity">
              {view.activity.map((notification) => (
                <li
                  key={notification.id}
                  className={`ed-activity__item ${
                    notification.type === 'alerta'
                      ? 'ed-activity__item--alerta'
                      : 'ed-activity__item--info'
                  }`}
                >
                  <p className="ed-activity__title">{notification.title}</p>
                  <p className="ed-activity__message">{notification.message}</p>
                  {notification.type === 'alerta' && (
                    <div className="ed-activity__actions">
                      <Link to="/students" className="ed-accion-texto">
                        <FileText className="h-3.5 w-3.5" />
                        {t('dashboard.activity.open_file')}
                      </Link>
                      <Link to="/schedule" className="ed-accion-texto">
                        <CalendarCheck2 className="h-3.5 w-3.5" />
                        {t('dashboard.activity.open_schedule')}
                      </Link>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="ed-grid-12__table">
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
            total={filteredRows.length}
            from={from}
            to={to}
            columns={columns}
            getRowKey={(student) => student.id}
            emptyMessage={t('dashboard.table.empty')}
            toolbar={
              <ListFilters
                label={t('dashboard.filters.label')}
                searchValue={search}
                onSearchChange={(value) => {
                  setSearch(value)
                  setPage(1)
                }}
                searchPlaceholder={t('dashboard.filters.search')}
                actions={
                  filtersActive ? (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setSearch('')
                        setArea('')
                        setAlertFilter('all')
                        setPage(1)
                      }}
                    >
                      {t('dashboard.filters.clear')}
                    </Button>
                  ) : undefined
                }
              >
                <Select
                  value={area}
                  onChange={(event) => {
                    setArea(event.target.value as EvaluationArea | '')
                    setPage(1)
                  }}
                  aria-label={t('dashboard.filters.area')}
                >
                  <option value="">{t('dashboard.filters.all_areas')}</option>
                  {view.areaSeries.map((item) => (
                    <option key={item.area} value={item.area}>
                      {item.label}
                    </option>
                  ))}
                </Select>
                <Select
                  value={alertFilter}
                  onChange={(event) => {
                    setAlertFilter(event.target.value as 'all' | 'alert' | 'no_alert')
                    setPage(1)
                  }}
                  aria-label={t('dashboard.filters.status')}
                >
                  <option value="all">{t('dashboard.filters.all_status')}</option>
                  <option value="alert">{t('dashboard.filters.with_alert')}</option>
                  <option value="no_alert">{t('dashboard.filters.no_alert')}</option>
                </Select>
              </ListFilters>
            }
          />
        </div>
      </div>
    </section>
  )
}
