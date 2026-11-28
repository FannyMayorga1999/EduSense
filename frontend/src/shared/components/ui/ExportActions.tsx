import { Download, FileSpreadsheet, Upload } from 'lucide-react'
import Button from '@/shared/components/ui/Button'

/**
 * Export/import actions of the EduSense UI kit: icon-only CSV, XLSX and upload
 * buttons inside an `.ed-toolbar__acciones` group. Labels (i18n) come from the
 * caller so the component stays presentation-only.
 *
 * @author Fanny Mayorga
 * @date   07-10-2026
 */

interface ExportActionsProps {
  onCsv?: () => void
  onXlsx?: () => void
  onImport?: () => void
  csvLabel: string
  xlsxLabel: string
  importLabel?: string
}

export default function ExportActions({
  onCsv,
  onXlsx,
  onImport,
  csvLabel,
  xlsxLabel,
  importLabel,
}: ExportActionsProps) {
  return (
    <div className="ed-toolbar__acciones">
      {onCsv && (
        <Button variant="secondary" iconOnly onClick={onCsv} title={csvLabel} aria-label={csvLabel}>
          <Download className="h-4 w-4" />
        </Button>
      )}
      {onXlsx && (
        <Button variant="secondary" iconOnly onClick={onXlsx} title={xlsxLabel} aria-label={xlsxLabel}>
          <FileSpreadsheet className="h-4 w-4" />
        </Button>
      )}
      {onImport && (
        <Button
          variant="secondary"
          iconOnly
          onClick={onImport}
          title={importLabel}
          aria-label={importLabel}
        >
          <Upload className="h-4 w-4" />
        </Button>
      )}
    </div>
  )
}