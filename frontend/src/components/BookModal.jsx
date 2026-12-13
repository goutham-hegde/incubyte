import { useState } from 'react'
import * as api from '../api'
import { bookingTotal, formatBandDay, formatBandTime, formatDateTime, formatPrice } from '../lib/eventStatus'
import { MinusIcon, PlusIcon } from './icons'
import Modal from './Modal'
import { Button, ErrorBanner, Field, Input } from './ui'
import Wristband from './Wristband'

// Past this many, the rest are summed up so the dialog stays short.
const MAX_BANDS = 4

/** Lets the user choose how many tickets to book, shows the running total, then books. */
export default function BookModal({ event, onClose, onBooked }) {
  const [tickets, setTickets] = useState(1)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  const max = event.seats_available
  const valid = Number.isInteger(tickets) && tickets >= 1 && tickets <= max

  const change = (value) => {
    setError('')
    setTickets(value)
  }

  async function handleSubmit(submitEvent) {
    submitEvent.preventDefault()
    if (!valid) {
      setError(`Choose a whole number of tickets between 1 and ${max}.`)
      return
    }
    setSubmitting(true)
    setError('')
    try {
      const booking = await api.bookEvent(event.id, tickets)
      onBooked(booking)
    } catch (err) {
      setError(err.message)
      setSubmitting(false)
    }
  }

  return (
    <Modal title="Book tickets" onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-5" noValidate>
        <div>
          <p className="font-display text-3xl uppercase leading-none [overflow-wrap:anywhere]">{event.name}</p>
          <p className="mt-1 text-sm text-ink-soft">
            {formatDateTime(event.starts_at)} · {event.venue}
          </p>
          <p className="text-sm text-ink-soft">
            {formatPrice(event.ticket_price)} per ticket · {max} available
          </p>
        </div>

        <Field label="Number of tickets" id="tickets" hint={`You can book between 1 and ${max} tickets.`}>
          <div className="flex items-center gap-3">
            <Button
              variant="secondary"
              aria-label="Decrease tickets"
              disabled={tickets <= 1 || submitting}
              className="!w-11 shrink-0 !px-0"
              onClick={() => change(Math.max(1, (Number.isInteger(tickets) ? tickets : 1) - 1))}
            >
              <MinusIcon />
            </Button>
            <Input
              id="tickets"
              type="number"
              inputMode="numeric"
              min={1}
              max={max}
              step={1}
              value={Number.isNaN(tickets) ? '' : tickets}
              onChange={(e) => change(e.target.value === '' ? NaN : Number(e.target.value))}
              className="text-center !text-lg font-extrabold"
            />
            <Button
              variant="secondary"
              aria-label="Increase tickets"
              disabled={tickets >= max || submitting}
              className="!w-11 shrink-0 !px-0"
              onClick={() => change(Math.min(max, (Number.isInteger(tickets) ? tickets : 0) + 1))}
            >
              <PlusIcon />
            </Button>
          </div>
        </Field>

        {/* One band per ticket. Decorative: the number above is the real value. */}
        {valid && (
          <div className="space-y-1.5" aria-hidden="true">
            {Array.from({ length: Math.min(tickets, MAX_BANDS) }, (_, index) => (
              <Wristband key={index} category={event.category} className="animate-band-in rounded-md !py-2">
                <span className="font-display text-lg uppercase leading-none">{formatBandDay(event.starts_at)} · {formatBandTime(event.starts_at)}</span>
              </Wristband>
            ))}
            {tickets > MAX_BANDS && <p className="text-sm font-bold text-ink-soft">and {tickets - MAX_BANDS} more</p>}
          </div>
        )}

        <div className="flex items-center justify-between border-t-2 border-dashed border-line pt-4">
          <span className="font-bold">Total</span>
          <span className="font-display text-4xl leading-none" data-testid="booking-total">
            {valid ? formatPrice(bookingTotal(event.ticket_price, tickets)) : '—'}
          </span>
        </div>

        <ErrorBanner message={error} />

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="ghost" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" loading={submitting}>
            Confirm booking
          </Button>
        </div>
      </form>
    </Modal>
  )
}
