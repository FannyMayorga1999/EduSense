import SocioeconomicFormsView from '@/features/psychopedagogic/features/socioeconomic/components/SocioeconomicFormsView'
import { useSocioeconomicForms } from '@/features/psychopedagogic/features/socioeconomic/hooks/useSocioeconomicForms'

/**
 * Thin page that mounts the socioeconomic forms listing.
 *
 * @author Fanny Mayorga | @date 08-10-2026
 */

export default function SocioeconomicListPage() {
  const forms = useSocioeconomicForms()

  return <SocioeconomicFormsView {...forms} />
}
