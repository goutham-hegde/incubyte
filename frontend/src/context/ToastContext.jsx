import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react'
import { AlertIcon, CheckIcon, CloseIcon } from '../components/icons'

const ToastContext = createContext(null)
const TOAST_DURATION_MS = 4000

const TONES = {
  success: 'border-ok',
  error: 'border-danger',
  info: 'border-ink',
}

const TONE_ICONS = {
  success: <CheckIcon className="h-5 w-5 shrink-0 text-ok" />,
  error: <AlertIcon className="h-5 w-5 shrink-0 text-danger" />,
  info: null,
}

/** Small, auto-dismissing notifications shown in the bottom-right corner. */
export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])
  const nextId = useRef(1)

  const dismiss = useCallback((id) => setToasts((all) => all.filter((t) => t.id !== id)), [])

  const notify = useCallback(
    (message, tone = 'info') => {
      const id = nextId.current++
      setToasts((all) => [...all, { id, message, tone }])
      setTimeout(() => dismiss(id), TOAST_DURATION_MS)
    },
    [dismiss],
  )

  const api = useMemo(
    () => ({
      success: (message) => notify(message, 'success'),
      error: (message) => notify(message, 'error'),
      info: (message) => notify(message, 'info'),
    }),
    [notify],
  )

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-4 bottom-4 z-[60] flex flex-col items-end gap-2 sm:inset-x-auto sm:right-4"
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            role="status"
            className={`pointer-events-auto flex w-full max-w-sm items-center gap-3 rounded-xl border-2 bg-white py-2 pl-4 pr-2 text-sm font-semibold shadow-[0_12px_28px_-10px_rgb(27_16_36/0.4)] ${TONES[toast.tone]}`}
          >
            {TONE_ICONS[toast.tone]}
            <span className="flex-1">{toast.message}</span>
            <button
              type="button"
              onClick={() => dismiss(toast.id)}
              aria-label="Dismiss notification"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-ink-soft hover:bg-ground"
            >
              <CloseIcon />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export function useToast() {
  const context = useContext(ToastContext)
  if (!context) throw new Error('useToast must be used inside <ToastProvider>')
  return context
}
