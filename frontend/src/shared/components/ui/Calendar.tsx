import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import Spinner from './Spinner'
import type { SchoolDayType } from '@/types'

/**
 * Month calendar of the EduSense UI kit used by the school-day panel.
 *
 * ISO weekdays (Monday first). Marks each date by type (`school_day`,
 * `holiday`, `special`), supports an optional selection and a min/max range
 * for the academic year bounds.
 *
 * @author Fanny Mayorga
 * @date   07-10-2026
 */

export interface CalendarMark {
  date: string
  type: SchoolDayType
  description?: string | null
}

interface CalendarProps {
  /** First day of the displayed month. */
  month: Date
  /** Dates to mark, usually the rows of the current month. */
  marks?: CalendarMark[]
  /** Selected date (`YYYY-MM-DD`) or `null`. */
  selected?: string | null
  /** Earliest selectable date (`YYYY-MM-DD`). */
  min?: string | null
  /** Latest selectable date (`YYYY-MM-DD`). */
  max?: string | null
  loading?: boolean
  onMonthChange: (month: Date) => void
  onSelect?: (date: string) => void
}

function toISODate(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

/** Day of the month of the first cell: Monday of the week of day 1. */
function gridStart(month: Date): Date {
  const first = new Date(month.getFullYear(), month.getMonth(), 1)
  const shift = (first.getDay() + 6) % 7

  return new Date(first.getFullYear(), first.getMonth(), 1 - shift)
}

/** Cells of a 7-column grid covering every week of the month. */
function buildCells(month: Date): Date[] {
  const start = gridStart(month)
  const last = new Date(month.getFullYear(), month.getMonth() + 1, 0)
  const endShift = (7 - ((last.getDay() + 6) % 7)) % 7
  const end = new Date(last.getFullYear(), last.getMonth(), last.getDate() + endShift)
  const cells: Date[] = []

  for (const cursor = new Date(start); cursor <= end; cursor.setDate(cursor.getDate() + 1)) {
    cells.push(new Date(cursor))
  }

  return cells
}

function addMonths(month: Date, delta: number): Date {
  return new Date(month.getFullYear(), month.getMonth() + delta, 1)
}

export default function Calendar({
  month,
  marks = [],
  selected = null,
  min = null,
  max = null,
  loading = false,
  onMonthChange,
  onSelect,
}: CalendarProps) {
  const { t, i18n } = useTranslation()
  const locale = i18n.language
  const cells = buildCells(month)

  const monthLabel = new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' }).format(month)
  const weekdayLabels = Array.from({ length: 7 }, (_, index) =>
    new Intl.DateTimeFormat(locale, { weekday: 'short' }).format(new Date(2024, 0, 1 + index)),
  )
  const fullDateLabel = new Intl.DateTimeFormat(locale, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })

  const marksByDate = new Map(marks.map((mark) => [mark.date, mark]))

  return (
    <div className="ed-calendar" aria-busy={loading}>
      <div className="ed-calendar__head">
        <button
          type="button"
          className="ed-calendar__nav"
          aria-label={t('calendar.prev_month')}
          onClick={() => onMonthChange(addMonths(month, -1))}
          disabled={loading}
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        <span className="ed-calendar__mes" aria-live="polite">
          {monthLabel}
        </span>
        <button
          type="button"
          className="ed-calendar__nav"
          aria-label={t('calendar.next_month')}
          onClick={() => onMonthChange(addMonths(month, 1))}
          disabled={loading}
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      <div className="ed-calendar__rejilla" role="grid" aria-label={monthLabel}>
        <div className="ed-calendar__semana" role="row">
          {weekdayLabels.map((label) => (
            <span key={label} className="ed-calendar__dia-s" role="columnheader">
              {label}
            </span>
          ))}
        </div>

        {loading ? (
          <div className="ed-calendar__carga">
            <Spinner />
          </div>
        ) : (
          <div className="ed-calendar__dias">
            {cells.map((date) => {
              const iso = toISODate(date)
              const mark = marksByDate.get(iso)
              const fueraMes = date.getMonth() !== month.getMonth()
              const seleccionado = selected !== null && selected === iso
              const fueraRango =
                (min !== null && iso < min) || (max !== null && iso > max)
              const seleccionable = onSelect !== undefined && !fueraRango
              const clases = [
                'ed-calendar__dia',
                fueraMes ? 'ed-calendar__dia--fuera' : '',
                mark ? `ed-calendar__dia--${mark.type}` : '',
                seleccionado ? 'ed-calendar__dia--activo' : '',
              ]
                .filter(Boolean)
                .join(' ')

              const content = (
                <>
                  <span className="ed-calendar__num">{date.getDate()}</span>
                  {mark?.description != null && mark.description !== '' && (
                    <span className="ed-calendar__nota" title={mark.description}>
                      •
                    </span>
                  )}
                </>
              )

              if (!seleccionable) {
                return (
                  <span
                    key={iso}
                    className={clases}
                    role="gridcell"
                    aria-selected={seleccionado}
                    aria-disabled="true"
                    title={fullDateLabel.format(date)}
                  >
                    {content}
                  </span>
                )
              }

              return (
                <button
                  key={iso}
                  type="button"
                  className={clases}
                  role="gridcell"
                  aria-selected={seleccionado}
                  aria-label={fullDateLabel.format(date)}
                  onClick={() => onSelect(iso)}
                >
                  {content}
                </button>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
