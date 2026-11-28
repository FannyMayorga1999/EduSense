import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import Card from '@/shared/components/ui/Card'

interface KpiCardProps {
  title: string
  value: string | number
  icon: LucideIcon
  accent?: string
  loading?: boolean
  hint?: string
  delta?: string
  deltaPositive?: boolean
  children?: ReactNode
}

export default function KpiCard({
  title,
  value,
  icon: Icon,
  accent = 'bg-primary-500',
  loading = false,
  hint,
  delta,
  deltaPositive = true,
  children,
}: KpiCardProps) {
  return (
    <Card className="ed-kpi">
      <div className="ed-kpi__head">
        <p className="ed-kpi__titulo">{title}</p>
        <span className={`ed-kpi__icono ${accent}`}>
          <Icon className="h-5 w-5" />
        </span>
      </div>

      {loading ? (
        <div className="ed-kpi__valor-skeleton" />
      ) : (
        <p className="ed-kpi__valor">{value}</p>
      )}

      {hint !== undefined && <p className="ed-kpi__hint">{hint}</p>}
      {children}

      {delta !== undefined && (
        <span className={`ed-kpi__delta ${deltaPositive ? 'ed-kpi__delta--up' : 'ed-kpi__delta--down'}`}>
          {delta}
        </span>
      )}
    </Card>
  )
}
