import { useEffect, useId, useRef } from 'react'
import { CloseIcon } from './icons'

const FOCUSABLE = 'button:not(:disabled), input:not(:disabled), select:not(:disabled), a[href]'

/** Accessible dialog: keeps focus inside, closes on Escape or backdrop click, locks page scroll while open. */
export default function Modal({ title, onClose, children, widthClass = 'max-w-md' }) {
  const titleId = useId()
  const dialog = useRef(null)

  // Move focus into the dialog once, and hand it back to whatever opened it.
  useEffect(() => {
    const opener = document.activeElement
    if (!dialog.current.contains(opener)) dialog.current.focus()
    return () => opener?.focus?.()
  }, [])

  useEffect(() => {
    const onKey = (event) => {
      if (event.key === 'Escape') onClose()
      if (event.key !== 'Tab') return
      const items = [...dialog.current.querySelectorAll(FOCUSABLE)]
      const edge = event.shiftKey ? items[0] : items[items.length - 1]
      if (document.activeElement === edge || document.activeElement === dialog.current) {
        event.preventDefault()
        ;(event.shiftKey ? items[items.length - 1] : items[0])?.focus()
      }
    }
    document.addEventListener('keydown', onKey)
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = previousOverflow
    }
  }, [onClose])

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-4">
      <div className="absolute inset-0 bg-ink/70" onClick={onClose} aria-hidden="true" />
      <div
        ref={dialog}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={`relative max-h-[92vh] w-full overflow-y-auto rounded-t-2xl bg-white shadow-2xl sm:rounded-2xl ${widthClass}`}
      >
        <div className="flex items-center justify-between gap-4 border-b border-line py-3 pl-6 pr-3">
          <h2 id={titleId} className="font-display text-3xl uppercase leading-none">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-ink-soft hover:bg-ground hover:text-ink"
          >
            <CloseIcon className="h-5 w-5" />
          </button>
        </div>
        <div className="px-6 py-5">{children}</div>
      </div>
    </div>
  )
}
