// Small shared building blocks so every page looks and behaves consistently.

import { AlertIcon } from './icons'

const BUTTON_VARIANTS = {
  primary: 'bg-ink text-white hover:bg-ink-hover',
  secondary: 'bg-white text-ink ring-[1.5px] ring-inset ring-ink hover:bg-ground',
  danger: 'bg-danger text-white hover:bg-[#8f1b22]',
  dangerOutline: 'bg-white text-danger ring-[1.5px] ring-inset ring-danger hover:bg-[#fdecec]',
  ghost: 'text-ink-soft hover:bg-ground',
  shell: 'text-white ring-[1.5px] ring-inset ring-white/60 hover:bg-white/10',
}

export function Button({ variant = 'primary', className = '', loading = false, disabled, children, ...props }) {
  return (
    <button
      type="button"
      disabled={disabled || loading}
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-5 text-sm font-bold transition-colors disabled:cursor-not-allowed disabled:bg-[#e4e0ea] disabled:text-muted disabled:ring-0 ${BUTTON_VARIANTS[variant]} ${className}`}
      {...props}
    >
      {loading && <Spinner size="h-4 w-4" />}
      {children}
    </button>
  )
}

export function Spinner({ size = 'h-6 w-6' }) {
  return (
    <svg className={`${size} animate-spin`} viewBox="0 0 24 24" fill="none" role="status" aria-label="Loading">
      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" className="opacity-20" />
      <path d="M22 12a10 10 0 0 0-10-10" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
    </svg>
  )
}

export function PageLoader({ label = 'Loading...' }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-24">
      <Spinner size="h-8 w-8" />
      <p className="text-sm font-semibold text-muted">{label}</p>
    </div>
  )
}

export function EmptyState({ title, message, action }) {
  return (
    <div className="flex flex-col items-center rounded-2xl border-2 border-dashed border-edge/60 px-6 py-14 text-center">
      {/* A blank band: nothing printed on it yet. */}
      <div className="wristband mb-6 w-52" style={{ '--band': 'var(--color-spent)' }} aria-hidden="true">
        <span />
        <span className="snap" />
      </div>
      <h3 className="font-display text-3xl uppercase leading-none">{title}</h3>
      {message && <p className="mt-2 max-w-md text-muted">{message}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  )
}

export function ErrorBanner({ message, onRetry }) {
  if (!message) return null
  return (
    <div role="alert" className="flex items-center gap-3 rounded-lg border-[1.5px] border-danger bg-[#fdecec] px-4 py-3 text-sm font-semibold text-[#8f1b22]">
      <AlertIcon className="h-5 w-5 shrink-0" />
      <span className="flex-1">{message}</span>
      {onRetry && (
        <button type="button" onClick={onRetry} className="shrink-0 font-extrabold underline underline-offset-4">
          Try again
        </button>
      )}
    </div>
  )
}

const FIELD_CLASSES =
  'block min-h-11 w-full min-w-0 rounded-lg border-[1.5px] border-edge bg-white px-3 text-base text-ink placeholder:text-muted hover:border-ink sm:text-sm'

export function Field({ label, id, hint, children }) {
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="mb-1.5 block text-sm font-bold">
        {label}
      </label>
      {children}
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
    </div>
  )
}

export function Input({ className = '', ...props }) {
  return <input className={`${FIELD_CLASSES} ${className}`} {...props} />
}

export function Select({ className = '', children, ...props }) {
  return (
    <select className={`${FIELD_CLASSES} ${className}`} {...props}>
      {children}
    </select>
  )
}
