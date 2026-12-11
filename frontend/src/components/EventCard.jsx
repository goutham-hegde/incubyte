import {
  CATEGORY_STYLES,
  bookingBlockedReason,
  canBook,
  formatDateTime,
  formatPrice,
  isLowOnSeats,
} from '../lib/eventStatus'
import { Button } from './ui'

/** One event in the dashboard grid. The Book button is disabled when sold out or already started. */
export default function EventCard({ event, onBook }) {
  const style = CATEGORY_STYLES[event.category] ?? CATEGORY_STYLES.concert
  const bookable = canBook(event)
  const blockedReason = bookingBlockedReason(event)

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200 transition hover:-translate-y-1 hover:shadow-xl">
      <div className={`relative flex h-28 items-end bg-gradient-to-br ${style.band} p-4`}>
        <span className="absolute right-4 top-3 text-5xl opacity-90 drop-shadow transition group-hover:scale-110" aria-hidden="true">
          {style.icon}
        </span>
        <span className="rounded-full bg-white/90 px-2.5 py-1 text-xs font-bold uppercase tracking-wide text-slate-700">
          {style.label}
        </span>
      </div>

      <div className="flex flex-1 flex-col gap-3 p-5">
        <div>
          <h3 className="text-lg font-bold leading-snug text-slate-900">{event.name}</h3>
          <p className="mt-0.5 text-xs font-medium text-slate-400">Code: {event.event_code}</p>
        </div>

        <ul className="space-y-1.5 text-sm text-slate-600">
          <li className="flex items-center gap-2">
            <span aria-hidden="true">📅</span>
            {formatDateTime(event.starts_at)}
          </li>
          <li className="flex items-center gap-2">
            <span aria-hidden="true">📍</span>
            {event.venue}
          </li>
        </ul>

        <div className="mt-auto flex items-end justify-between gap-3 pt-2">
          <div>
            <p className="text-2xl font-extrabold text-slate-900">{formatPrice(event.ticket_price)}</p>
            <p
              className={`text-xs font-semibold ${
                event.seats_available === 0 ? 'text-rose-600' : isLowOnSeats(event) ? 'text-amber-600' : 'text-slate-500'
              }`}
            >
              {event.seats_available === 0
                ? 'No seats left'
                : isLowOnSeats(event)
                  ? `Only ${event.seats_available} left!`
                  : `${event.seats_available} seats available`}
            </p>
          </div>
          <Button onClick={() => onBook(event)} disabled={!bookable} aria-label={`Book ${event.name}`}>
            {bookable ? 'Book' : blockedReason}
          </Button>
        </div>
      </div>
    </article>
  )
}
