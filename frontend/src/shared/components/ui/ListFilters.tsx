import type { ReactNode } from 'react'
import { Search } from 'lucide-react'
import Input from '@/shared/components/ui/Input'

/**
 * Filters panel of the EduSense UI kit: a search box followed by filter slots
 * (e.g. MultiSelect) on the left and an optional action pill (e.g. export
 * actions) on the right. Renders the two-column grid from `.ed-toolbar__filtros`.
 *
 * @author Fanny Mayorga
 * @date   07-10-2026
 */

interface ListFiltersProps {
  label: string
  searchValue: string
  onSearchChange: (value: string) => void
  searchPlaceholder: string
  searchAriaLabel?: string
  actions?: ReactNode
  children: ReactNode
}

export default function ListFilters({
  label,
  searchValue,
  onSearchChange,
  searchPlaceholder,
  searchAriaLabel,
  actions,
  children,
}: ListFiltersProps) {
  return (
    <section className="ed-panel ed-panel--filtros" aria-label={label}>
      <div className="ed-toolbar__filtros">
        <div className="ed-toolbar__filtros-controls">
          <div className="ed-toolbar__busqueda">
            <Search className="ed-toolbar__icono" />
            <Input
              type="search"
              value={searchValue}
              onChange={(event) => onSearchChange(event.target.value)}
              placeholder={searchPlaceholder}
              className="pl-9"
              aria-label={searchAriaLabel ?? searchPlaceholder}
            />
          </div>
          {children}
        </div>

        {actions && <div className="ed-toolbar__grupo sm:justify-self-end">{actions}</div>}
      </div>
    </section>
  )
}