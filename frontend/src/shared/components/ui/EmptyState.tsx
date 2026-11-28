import type { LucideIcon } from 'lucide-react'
import { Inbox } from 'lucide-react'
import Button from './Button'

interface EmptyStateProps {
  title: string
  description?: string
  actionLabel?: string
  onAction?: () => void
  icon?: LucideIcon
}

export default function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
  icon: Icon = Inbox,
}: EmptyStateProps) {
  return (
    <div className="ed-empty">
      <span className="ed-empty__icon">
        <Icon className="h-6 w-6" />
      </span>
      <p className="ed-empty__title">{title}</p>
      {description !== undefined && <p className="ed-empty__desc">{description}</p>}
      {actionLabel !== undefined && onAction !== undefined && (
        <Button type="button" onClick={onAction}>
          {actionLabel}
        </Button>
      )}
    </div>
  )
}
