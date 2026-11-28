import type { ReactNode } from 'react'

/**
 * Page header of the EduSense UI kit: title, optional subtitle and an action
 * slot rendered to the side.
 *
 * @author Fanny Mayorga
 * @date   07-10-2026
 */

interface PageHeaderProps {
  title: string
  subtitle?: string
  children?: ReactNode
}

export default function PageHeader({ title, subtitle, children }: PageHeaderProps) {
  return (
    <div className="ed-page__encabezado">
      <div>
        <h1 className="ed-page__title">{title}</h1>
        {subtitle && <p className="ed-page__subtitle">{subtitle}</p>}
      </div>
      {children}
    </div>
  )
}