import { useState } from 'react'
import * as api from '../api'
import { bookingTotal, formatDateTime, formatPrice } from '../lib/eventStatus'
import Modal from './Modal'
import { Button, ErrorBanner, Field, Input } from './ui'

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
        <div className="rounded-xl bg-slate-50 p-4">
          <p className="font-bold text-slate-900">{event.name}</p>
          <p className="mt-0.5 text-sm text-slate-500">
            {formatDateTime(event.starts_at)} · {event.venue}
          </p>
          <p className="mt-2 text-sm text-slate-600">
            {formatPrice(event.ticket_price)} per ticket · {max} available
          </p>
        </div>

        <Field label="Number of tickets" id="tickets" hint={`You can book between 1 and ${max} tickets.`}>
          <div className="flex items-center gap-3">
            <Button
              variant="secondary"
              aria-label="Decrease tickets"
              disabled={tickets <= 1 || submitting}
              onClick={() => change(Math.max(1, (Number.isInteger(tickets) ? tickets : 1) - 1))}
            >
              −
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
              className="text-center text-lg font-bold"
            />
            <Button
              variant="secondary"
              aria-label="Increase tickets"
              disabled={tickets >= max || submitting}
              onClick={() => change(Math.min(max, (Number.isInteger(tickets) ? tickets : 0) + 1))}
            >
              +
            </Button>
          </div>
        </Field>

        <div className="flex items-center justify-between rounded-xl bg-indigo-50 px-4 py-3">
          <span className="text-sm font-medium text-indigo-900">Total</span>
          <span className="text-2xl font-extrabold text-indigo-900" data-testid="booking-total">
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
