import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { useDashboard } from './useDashboard'
import type { EvaluationArea, Notification, StudentSummary } from '@/types'

const AREAS: EvaluationArea[] = ['attention', 'reading_writing', 'math', 'motor']

export interface AreaSeriesItem {
  area: EvaluationArea
  label: string
  count: number
  score: number
}

export interface DashboardView {
  totalStudents: number
  evaluated: number
  alerts: number
  sessions: number
  coverage: number
  averageScore: number
  topArea: AreaSeriesItem | null
  areaSeries: AreaSeriesItem[]
  sparkline: number[]
  activity: Notification[]
  rows: StudentSummary[]
}

export function useDashboardView() {
  const dashboard = useDashboard()
  const { t } = useTranslation()

  const view = useMemo<DashboardView>(() => {
    const students = dashboard.data?.students ?? []
    const counts = new Map<EvaluationArea, { count: number; total: number }>()

    for (const area of AREAS) {
      counts.set(area, { count: 0, total: 0 })
    }

    for (const student of students) {
      if (student.last_area === null) {
        continue
      }

      const item = counts.get(student.last_area)
      if (item === undefined) {
        continue
      }

      item.total += student.score
      if (student.alerted) {
        item.count += 1
      }
    }

    const areaSeries = AREAS.map((area) => {
      const item = counts.get(area) ?? { count: 0, total: 0 }

      return {
        area,
        label: students.find((student) => student.last_area === area)?.area_label ?? t(`dashboard.areas.${area}`),
        count: item.count,
        score: item.count > 0 ? Math.round(item.total / item.count) : 0,
      }
    })

    const topArea = areaSeries.reduce<AreaSeriesItem | null>((top, item) => {
      if (item.count === 0) {
        return top
      }

      return top === null || item.count > top.count ? item : top
    }, null)

    const totalStudents = dashboard.data?.total_students ?? 0
    const evaluated = dashboard.data?.evaluated_students ?? 0
    const averageScore =
      students.length > 0
        ? Math.round(students.reduce((sum, student) => sum + student.score, 0) / students.length)
        : 0

    return {
      totalStudents,
      evaluated,
      alerts: dashboard.data?.active_alerts ?? 0,
      sessions: dashboard.data?.pending_sessions_today ?? 0,
      coverage: totalStudents > 0 ? Math.round((evaluated / totalStudents) * 100) : 0,
      averageScore,
      topArea,
      areaSeries,
      sparkline: students.slice(-10).map((student) => student.score),
      activity: dashboard.notifications,
      rows: students,
    }
  }, [dashboard.data, dashboard.notifications, t])

  return { ...dashboard, view }
}
