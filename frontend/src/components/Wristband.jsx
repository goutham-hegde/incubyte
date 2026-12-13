/**
 * The band that identifies an event or a booking.
 * `state` is "open" (category colour), "spent" (sold out or started) or "cut" (cancelled).
 */
export default function Wristband({ category, state = 'open', className = '', children }) {
  const colour = category ? `cat-${category}` : ''
  return (
    <div
      className={`wristband ${colour} ${className}`}
      style={state === 'open' ? undefined : { '--band': 'var(--color-spent)' }}
    >
      <div className="min-w-0">{children}</div>
      {state === 'cut' ? <span className="cut" aria-hidden="true" /> : <span className="snap" aria-hidden="true" />}
    </div>
  )
}
