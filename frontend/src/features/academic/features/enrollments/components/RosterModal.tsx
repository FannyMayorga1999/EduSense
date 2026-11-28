import { useTranslation } from 'react-i18next'
import { Loader2, UserPlus, X } from 'lucide-react'
import type { useRoster } from '@/features/academic/features/enrollments/hooks/useRoster'
import Button from '@/shared/components/ui/Button'
import Input from '@/shared/components/ui/Input'
import Checkbox from '@/shared/components/ui/Checkbox'
import Badge from '@/shared/components/ui/Badge'
import Modal from '@/shared/components/ui/Modal'

/**
 * Roster of a parallel with multi-selection of assignable students and
 * bulk assignment. Shows the current roster, the available students with
 * search/select-all and, after confirming, the created/updated/failed
 * report of POST /enrollments/bulk.
 *
 * @author Fanny Mayorga | @date 08-10-2026
 */

type RosterModalProps = ReturnType<typeof useRoster>

export default function RosterModal(props: RosterModalProps) {
  const { t } = useTranslation()

  const {
    canManage,
    parallel,
    roster,
    rosterTotal,
    loading,
    search,
    setSearch,
    available,
    selected,
    allVisibleSelected,
    toggleStudent,
    toggleAllVisible,
    requestAssign,
    assigning,
    result,
    studentName,
    closeRoster,
  } = props

  if (parallel === null) {
    return null
  }

  return (
    <Modal
      open
      onClose={closeRoster}
      title={t('enrollments.roster.title', { name: parallel.name })}
      subtitle={`${parallel.course?.name ?? ''} · ${parallel.term?.name ?? ''}`}
      size="wide"
      footer={
        <div className="ed-acciones ed-acciones--simple">
          <Button variant="secondary" type="button" onClick={closeRoster} className="ed-acciones__ancho">
            <X className="h-4 w-4" />
            {t('enrollments.bulk.cancel')}
          </Button>

          {canManage && (
            <Button
              type="button"
              onClick={requestAssign}
              loading={assigning}
              disabled={selected.length === 0 || loading}
              className="ed-acciones__ancho"
            >
              <UserPlus className="h-4 w-4" />
              {assigning ? t('enrollments.bulk.processing') : t('enrollments.bulk.assign')}
            </Button>
          )}
        </div>
      }
    >
      {loading ? (
        <p className="ed-pista">
          <Loader2 className="inline h-4 w-4 animate-spin" />
        </p>
      ) : (
        <>
          <div className="ed-resumen">
            <Badge tone="emerald">{t('enrollments.roster.total', { count: rosterTotal })}</Badge>

            {result !== null && (
              <>
                <Badge tone="emerald">{t('enrollments.results.created', { count: result.created })}</Badge>
                <Badge tone="sky">{t('enrollments.results.updated', { count: result.updated })}</Badge>
                <Badge tone={result.failed > 0 ? 'rose' : 'stone'}>
                  {t('enrollments.results.failed', { count: result.failed })}
                </Badge>
              </>
            )}
          </div>

          {result !== null && result.errors.length > 0 && (
            <div className="ed-alerta" role="alert">
              <p className="mb-1 font-semibold">{t('enrollments.results.errors_title')}</p>
              <ul className="ed-lista-errores">
                {result.errors.map((error) => (
                  <li key={error.student_id}>
                    <strong>{studentName(error.student_id)}</strong>: {error.message}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="ed-malla">
            <section aria-label={t('enrollments.roster.title', { name: parallel.name })}>
              <h3 className="ed-subtitulo">{t('enrollments.roster.title', { name: parallel.name })}</h3>

              {roster.length === 0 ? (
                <p className="ed-pista">{t('enrollments.roster.empty')}</p>
              ) : (
                <ul className="ed-lista-roster">
                  {roster.map((student) => (
                    <li key={student.id} className="ed-lista-roster__item">
                      <span className="ed-lista-roster__nombre">{student.last_name}, {student.first_name}</span>
                      <span className="ed-lista-roster__doc">{student.document_number ?? '—'}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section aria-label={t('enrollments.roster.available')}>
              <h3 className="ed-subtitulo">{t('enrollments.roster.available')}</h3>

              <Input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder={t('enrollments.roster.search')}
                aria-label={t('enrollments.roster.search')}
              />

              <div className="ed-seleccion-acciones">
                <Checkbox
                  checked={allVisibleSelected}
                  onChange={toggleAllVisible}
                  label={
                    allVisibleSelected
                      ? t('enrollments.roster.deselect_all')
                      : t('enrollments.roster.select_all')
                  }
                />
                <span className="ed-pista">{selected.length}</span>
              </div>

              {available.length === 0 ? (
                <p className="ed-pista">{t('enrollments.roster.no_available')}</p>
              ) : (
                <ul className="ed-lista-roster">
                  {available.map((student) => (
                    <li key={student.id} className="ed-lista-roster__item">
                      <Checkbox
                        checked={selected.includes(student.id)}
                        onChange={() => toggleStudent(student.id)}
                        label={
                          <>
                            <span className="ed-lista-roster__nombre">
                              {student.last_name}, {student.first_name}
                            </span>
                            <span className="ed-lista-roster__doc">
                              {student.document_number ?? '—'}
                            </span>
                          </>
                        }
                      />
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </>
      )}
    </Modal>
  )
}
