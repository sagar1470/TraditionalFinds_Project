import React, { useEffect, useId, useRef } from 'react'
import { FiX } from 'react-icons/fi'

const SIZES = {
  sm: 'max-w-sm',
  md: 'max-w-lg',
  lg: 'max-w-2xl',
  xl: 'max-w-4xl',
  full: 'max-w-6xl',
}

/**
 * Shared dialog shell.
 *
 * Every modal in the app (change role, image viewer, upload/edit product,
 * delivery details) had its own hand-rolled backdrop, and none of them handled
 * Escape, background scroll locking or focus. This centralises that.
 *
 * Presents as a bottom sheet on small screens and a centred dialog from `sm` up,
 * which is much easier to reach one-handed on a phone.
 *
 * @param {string}  title        heading text (omit with `bare` for a lightbox)
 * @param {string}  description  optional supporting line under the title
 * @param {string}  size         sm | md | lg | xl | full
 * @param {node}    footer       pinned action area, not part of the scroll region
 * @param {boolean} bare         render children only, no header/footer chrome
 */
const Modal = ({
  onClose,
  title,
  description,
  size = 'md',
  footer,
  bare = false,
  children,
  className = '',
}) => {
  const dialogRef = useRef(null)
  const headingId = useId()

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.stopPropagation()
        onClose?.()
      }
    }

    document.addEventListener('keydown', handleKeyDown)

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    // Move focus into the dialog so keyboard users aren't left behind it
    const previouslyFocused = document.activeElement
    dialogRef.current?.focus()

    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = previousOverflow
      if (previouslyFocused instanceof HTMLElement) previouslyFocused.focus()
    }
  }, [onClose])

  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center sm:items-center sm:p-4">
      <div
        className="absolute inset-0 animate-fade-in bg-ink-950/50 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden="true"
      />

      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? headingId : undefined}
        tabIndex={-1}
        className={`relative flex max-h-[92vh] w-full ${SIZES[size] || SIZES.md} animate-scale-in flex-col overflow-hidden rounded-t-2xl bg-white shadow-2xl focus:outline-none sm:rounded-2xl ${className}`}
      >
        {bare ? (
          <>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="absolute right-3 top-3 z-10 rounded-full bg-white/90 p-2 text-ink-700 shadow-card backdrop-blur transition-colors hover:bg-white hover:text-clay-700"
            >
              <FiX className="h-5 w-5" aria-hidden="true" />
            </button>
            {children}
          </>
        ) : (
          <>
            <div className="flex items-start justify-between gap-4 border-b border-ink-200 px-5 py-4">
              <div className="min-w-0">
                <h2 id={headingId} className="text-lg font-semibold text-ink-950">
                  {title}
                </h2>
                {description && <p className="mt-0.5 text-sm text-ink-500">{description}</p>}
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close"
                className="-mr-2 -mt-1 shrink-0 rounded-full p-2 text-ink-500 transition-colors hover:bg-ink-100 hover:text-ink-950"
              >
                <FiX className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-5">{children}</div>

            {footer && <div className="border-t border-ink-200 px-5 py-4">{footer}</div>}
          </>
        )}
      </div>
    </div>
  )
}

export default Modal
