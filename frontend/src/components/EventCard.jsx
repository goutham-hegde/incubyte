import {
  CATEGORY_STYLES,
  bookingBlockedReason,
  canBook,
  formatBandDay,
  formatBandTime,
  formatPrice,
  isLowOnSeats,
} from '../lib/eventStatus'
import { Button } from './ui'
import Wristband from './Wristband'

/** One event in the dashboard grid. The Book button is disabled when sold out or already started. */
export default function EventCard({ event, onBook }) {
  const category = CATEGORY_STYLES[event.category] ?? CATEGORY_STYLES.concert
  const bookable = canBook(event)
  const blockedReason = bookingBlockedReason(event)
  const low = isLowOnSeats(event)

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl bg-white shadow-[0_1px_2px_rgb(27_16_36/0.12),0_6px_16px_-8px_rgb(27_16_36/0.18)] transition-shadow hover:shadow-[0_2px_4px_rgb(27_16_36/0.14),0_18px_32px_-14px_rgb(27_16_36/0.35)]">
      <Wristband category={event.category} state={bookable ? 'open' : 'spent'}>
        <time dateTime={event.starts_at} className="block font-display text-[2rem] uppercase leading-none">
          {formatBandDay(event.starts_at)}
        </time>
        <span className="mt-1 block text-sm font-bold">
          {formatBandTime(event.starts_at)} · {category.label}
        </span>
      </Wristband>

      <div className="flex flex-1 flex-col p-5">
        <h3 className="font-display text-[2.125rem] uppercase leading-[0.95] [overflow-wrap:anywhere]">{event.name}</h3>
        <p className="mt-2 text-ink-soft">{event.venue}</p>
        <p className="text-sm text-muted">Code {event.event_code}</p>

        <div className="mt-auto flex items-end justify-between gap-3 pt-5">
          <div>
            <p className="font-display text-[2.125rem] leading-none">{formatPrice(event.ticket_price)}</p>
            <p
              className={`mt-1 text-sm font-bold ${
                event.seats_available === 0 ? 'text-danger' : low ? 'text-warn' : 'text-ink-soft'
              }`}
            >
              {event.seats_available === 0
                ? 'No seats left'
                : low
                  ? `Only ${event.seats_available} left!`
                  : `${event.seats_available} seats available`}
            </p>
          </div>
          <Button onClick={() => onBook(event)} disabled={!bookable} aria-label={`Book ${event.name}`} className="!px-7">
            {bookable ? 'Book' : blockedReason}
          </Button>
        </div>
      </div>
    </article>
  )
}
