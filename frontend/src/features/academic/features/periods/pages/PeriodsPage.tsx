import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { RefreshCw } from 'lucide-react'
import { PeriodsTree, usePeriods } from '@/features/academic/features/periods'
import CalendarPanel from '@/features/academic/features/periods/components/CalendarPanel'
import { formatDate } from '@/shared/utils/format'
import PageHeader from '@/shared/components/ui/PageHeader'
import Select from '@/shared/components/ui/Select'

/**
 * "/periods" page: thin composition of the academic sub-periods module. It
 * owns the shared term selector, the reload action and the tab switch
 * between the year structure tree and the school-day calendar panel.
 *
 * @author Fanny Mayorga | @date 07-10-2026
 */

type ViewKey = 'estructura' | 'calendario'

export default function PeriodsPage() {
  const { t } = useTranslation()
  const periods = usePeriods()
  const [view, setView] = useState<ViewKey>('estructura')
  const [reloadKey, setReloadKey] = useState<number>(0)

  const tabs: Array<{ key: ViewKey; label: string }> = [
    { key: 'estructura', label: t('subperiods.tab_structure') },
    { key: 'calendario', label: t('calendar.title') },
  ]

  const reload = (): void => {
    periods.reload()
    setReloadKey((key) => key + 1)
  }

  return (
    <section className="mod-academic mod-periods space-y-6" aria-label={t('subperiods.title')}>
      <PageHeader title={t('subperiods.title')} subtitle={t('subperiods.subtitle')} />

      {periods.error !== null && <div className="ed-banner ed-banner--error">{periods.error}</div>}

      <div className="ed-card">
        <div className="ed-toolbar">
          <div className="ed-toolbar__grupo">
            <label htmlFor="period_term" className="text-sm font-medium">
              {t('subperiods.term')}
            </label>
            <Select
              id="period_term"
              value={periods.termId ?? ''}
              onChange={(event) => periods.setTermId(Number(event.target.value))}
              disabled={periods.terms.length === 0}
            >
              {periods.terms.map((option) => (
                <option key={option.id} value={option.id}>
                  {option.name}
                </option>
              ))}
            </Select>

            <p className="ed-toolbar__info">
              {periods.term !== null &&
                `${formatDate(periods.term.start_date)} — ${formatDate(periods.term.end_date)}`}
            </p>
          </div>

          <div className="ed-toolbar__acciones">
            <button
              type="button"
              onClick={reload}
              title={t('subperiods.actions.reload')}
              aria-label={t('subperiods.actions.reload')}
              className="ed-item-accion"
            >
              <RefreshCw className={`h-4 w-4${periods.loading ? ' ed-spinner' : ''}`} />
            </button>

            <div className="ed-periodos-tabs" role="tablist">
              {tabs.map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  className="ed-periodos-tab"
                  aria-selected={view === tab.key}
                  onClick={() => setView(tab.key)}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {view === 'estructura' ? (
        <PeriodsTree {...periods} />
      ) : (
        <CalendarPanel term={periods.term} roots={periods.roots} reloadKey={reloadKey} />
      )}
    </section>
  )
}
