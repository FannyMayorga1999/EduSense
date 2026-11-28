interface SkeletonCardProps {
  className?: string
  lines?: number
}

export default function SkeletonCard({ className = '', lines = 3 }: SkeletonCardProps) {
  return (
    <div className={`ed-skeleton-card ${className}`.trim()} aria-hidden="true">
      <div className="ed-skeleton ed-skeleton-card__head" />
      <div className="ed-skeleton ed-skeleton-card__value" />
      <div className="ed-skeleton-card__lines">
        {Array.from({ length: lines }).map((_, index) => (
          <div key={index} className="ed-skeleton ed-skeleton-card__line" />
        ))}
      </div>
    </div>
  )
}
