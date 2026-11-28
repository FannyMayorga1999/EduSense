import { useParams } from 'react-router-dom'
import SocioeconomicFormView from '@/features/psychopedagogic/features/socioeconomic/components/SocioeconomicFormView'
import { useSocioeconomicFormDetail } from '@/features/psychopedagogic/features/socioeconomic/hooks/useSocioeconomicFormDetail'

/**
 * Thin page that mounts one socioeconomic form by its route id.
 *
 * @author Fanny Mayorga | @date 08-10-2026
 */

export default function SocioeconomicFormPage() {
  const { formId } = useParams<{ formId: string }>()
  const detail = useSocioeconomicFormDetail(Number(formId))

  return <SocioeconomicFormView {...detail} formId={Number(formId)} />
}
