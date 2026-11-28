import type { ReactNode } from 'react'
import { Check, X } from 'lucide-react'
import Modal from '@/shared/components/ui/Modal'
import Button from '@/shared/components/ui/Button'

/**
 * Confirmation dialog of the EduSense UI kit: a Modal with a cancel/confirm
 * footer. Optional children extend the body (e.g. an input for bulk actions).
 *
 * @author Fanny Mayorga
 * @date   07-10-2026
 */

interface ConfirmDialogProps {
  open: boolean
  onClose: () => void
  onConfirm: () => void
  title: string
  message: ReactNode
  confirmLabel: string
  cancelLabel: string
  executingLabel?: string
  loading?: boolean
  tone?: 'danger' | 'primary'
  children?: ReactNode
}

export default function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  message,
  confirmLabel,
  cancelLabel,
  executingLabel,
  loading = false,
  tone = 'danger',
  children,
}: ConfirmDialogProps) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      footer={
        <div className="ed-acciones ed-acciones--simple">
          <Button variant="secondary" onClick={onClose} className="ed-acciones__ancho">
            <X className="h-4 w-4" />
            {cancelLabel}
          </Button>
          <Button
            variant={tone}
            loading={loading}
            onClick={onConfirm}
            className="ed-acciones__ancho"
          >
            <Check className="h-4 w-4" />
            {loading && executingLabel ? executingLabel : confirmLabel}
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        <p className="text-sm leading-relaxed text-stone-600 dark:text-stone-300">{message}</p>
        {children}
      </div>
    </Modal>
  )
}