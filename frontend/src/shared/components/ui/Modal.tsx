import { useEffect, useId, useRef } from 'react'
import type { FormEvent, ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { X } from 'lucide-react'
import { lockScroll, unlockScroll } from '@/shared/utils/scrollLock'

interface ModalProps {
  open: boolean
  onClose: () => void
  title: string
  subtitle?: string
  size?: 'md' | 'lg' | 'xl' | 'wide' | 'fullscreen'
  children: ReactNode
  footer?: ReactNode
  as?: 'div' | 'form'
  onSubmit?: (event: FormEvent) => void
}

const FOCUSABLE =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

export default function Modal({
  open,
  onClose,
  title,
  subtitle,
  size = 'md',
  children,
  footer,
  as = 'div',
  onSubmit,
}: ModalProps) {
  const { t } = useTranslation()
  const overlayRef = useRef<HTMLDivElement>(null)
  const rawId = useId().replace(/:/g, '')
  const titleId = `${rawId}-title`
  const subtitleId = `${rawId}-subtitle`
  const closeLabel = t('common.close')

  useEffect(() => {
    if (!open) {
      return
    }

    const previouslyFocused = document.activeElement as HTMLElement | null

    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        onClose()
        return
      }

      if (event.key !== 'Tab') {
        return
      }

      const focusables = Array.from(
        overlayRef.current?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? [],
      ).filter((element) => element.getAttribute('aria-hidden') !== 'true')

      if (focusables.length === 0) {
        event.preventDefault()
        overlayRef.current?.focus()
        return
      }

      const first = focusables[0]
      const last = focusables[focusables.length - 1]

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    lockScroll()

    const frame = window.requestAnimationFrame(() => {
      const focusables = overlayRef.current?.querySelectorAll<HTMLElement>(FOCUSABLE)
      const target = focusables !== undefined && focusables.length > 0 ? focusables[0] : overlayRef.current
      target?.focus()
    })

    return () => {
      window.cancelAnimationFrame(frame)
      window.removeEventListener('keydown', handleKeyDown)
      unlockScroll()
      previouslyFocused?.focus()
    }
  }, [open, onClose])

  if (!open) {
    return null
  }

  const Panel = as

  return (
    <div
      ref={overlayRef}
      tabIndex={-1}
      className={`ed-modal__overlay${size === 'fullscreen' ? ' ed-modal__overlay--fullscreen' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      aria-describedby={subtitle !== undefined ? subtitleId : undefined}
    >
      <div className="ed-modal__fondo" onClick={onClose} aria-hidden="true" />

      <Panel
        className={`ed-modal__panel ed-modal__panel--${size}`}
        onSubmit={as === 'form' ? onSubmit : undefined}
      >
        <div className="ed-modal__header">
          <div className="ed-modal__head">
            <h2 id={titleId} className="ed-modal__title">
              {title}
            </h2>
            {subtitle !== undefined && (
              <p id={subtitleId} className="ed-modal__subtitle">
                {subtitle}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            title={closeLabel}
            aria-label={closeLabel}
            className="ed-modal__close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="ed-modal__body">{children}</div>

        {footer != null && <div className="ed-modal__footer">{footer}</div>}
      </Panel>
    </div>
  )
}
