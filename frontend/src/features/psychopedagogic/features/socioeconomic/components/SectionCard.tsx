import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import Badge from '@/shared/components/ui/Badge'
import type { FormSection } from '@/types'

/**
 * Visual container of a template section: translated title from the
 * `label_key`, repeatability badge and a footer slot for the save action.
 *
 * @author Fanny Mayorga | @date 08-10-2026
 */

export interface SectionCardProps {
  section: FormSection
  footer?: ReactNode
  children: ReactNode
}

export default function SectionCard({ section, footer, children }: SectionCardProps) {
  const { t } = useTranslation()

  return (
    <section className="ed-seccion-ficha" aria-label={t(section.label_key)}>
      <header className="ed-seccion-ficha__cabecera">
        <h3 className="ed-seccion-ficha__titulo">{t(section.label_key)}</h3>

        {section.is_repeatable && (
          <Badge tone="sky">
            {t('socioeconomic.form.repeatable_badge', { max: section.max_repeats ?? '—' })}
          </Badge>
        )}
      </header>

      {children}

      {footer !== undefined && <footer className="ed-seccion-ficha__pie">{footer}</footer>}
    </section>
  )
}
