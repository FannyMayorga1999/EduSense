import EnrollmentsView from '@/features/academic/features/enrollments/components/EnrollmentsView'
import { useParallels } from '@/features/academic/features/enrollments/hooks/useParallels'
import { useRoster } from '@/features/academic/features/enrollments/hooks/useRoster'

/**
 * Thin page that mounts the structured parallels module.
 *
 * @author Fanny Mayorga | @date 08-10-2026
 */

export default function EnrollmentsPage() {
  const parallels = useParallels()
  const roster = useRoster(parallels.reload)

  return <EnrollmentsView {...parallels} roster={roster} />
}
