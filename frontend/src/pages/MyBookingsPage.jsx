import { QRCodeSVG } from 'qrcode.react'
import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import * as api from '../api'
import ConfirmDialog from '../components/ConfirmDialog'
import { Button, EmptyState, ErrorBanner, PageLoader } from '../components/ui'
import Wristband from '../components/Wristband'
import { useToast } from '../context/ToastContext'
import { canCancel, formatBandDay, formatBandTime, formatDateTime, formatPrice, hasStarted } from '../lib/eventStatus'

function bandFor(booking) {
  if (booking.status === 'cancelled') return { state: 'cut', label: 'Cancelled' }
  if (hasStarted(booking.event)) return { state: 'spent', label: 'Event started' }
  return { state: 'open', label: 'Confirmed' }
}

export default function MyBookingsPage() {
  const toast = useToast()
  const [bookings, setBookings] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [cancelling, setCancelling] = useState(null)

  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let ignore = false
    api
      .listMyBookings()
      .then((data) => !ignore && setBookings(data))
      .catch((err) => !ignore && setError(err.message))
      .finally(() => !ignore && setLoading(false))
    return () => {
      ignore = true
    }
  }, [reloadKey])

  // Retry: show the spinner again and re-run the effect above.
  const load = useCallback(() => {
    setLoading(true)
    setError('')
    setReloadKey((key) => key + 1)
  }, [])

  async function confirmCancel() {
    const updated = await api.cancelBooking(cancelling.id) // errors surface inside the dialog
    setBookings((all) => all.map((b) => (b.id === updated.id ? updated : b)))
    toast.success(`Booking for ${cancelling.event.name} cancelled. Your tickets were released.`)
    setCancelling(null)
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6">
      <div>
        <h1 className="font-display text-5xl uppercase leading-none">My bookings</h1>
        <p className="mt-2 text-muted">Every ticket you’ve booked, in one place.</p>
      </div>

      <ErrorBanner message={error} onRetry={load} />

      {loading ? (
        <PageLoader label="Loading your bookings..." />
      ) : !error && bookings.length === 0 ? (
        <EmptyState
          title="No bookings yet"
          message="When you book an event it will show up here."
          action={
            <Link to="/" className="inline-flex min-h-11 items-center rounded-full bg-ink px-6 text-sm font-bold text-white hover:bg-ink-hover">
              Browse events
            </Link>
          }
        />
      ) : (
        <ul className="space-y-4">
          {bookings.map((booking) => {
            const band = bandFor(booking)
            return (
              <li key={booking.id} className="overflow-hidden rounded-2xl bg-white shadow-[0_1px_2px_rgb(27_16_36/0.12),0_6px_16px_-8px_rgb(27_16_36/0.18)]">
                <Wristband state={band.state}>
                  <p className="font-display text-2xl uppercase leading-none">{formatBandDay(booking.event.starts_at)}</p>
                  <p className="mt-1 text-sm font-bold">
                    {formatBandTime(booking.event.starts_at)} · {band.label}
                  </p>
                </Wristband>

                <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
                  {/* A cancelled booking admits nobody, so it gets no QR code. */}
                  {booking.status !== 'cancelled' && (
                    <QRCodeSVG
                      value={booking.booking_code}
                      size={112}
                      marginSize={1}
                      fgColor="#1b1024"
                      className="shrink-0 self-center rounded-md border border-line"
                      aria-label={`QR code for booking ${booking.booking_code}`}
                    />
                  )}

                  <div className="min-w-0 flex-1">
                    <h2 className="font-display text-3xl uppercase leading-none [overflow-wrap:anywhere]">{booking.event.name}</h2>
                    <p className="mt-2 text-ink-soft">{booking.event.venue}</p>
                    <p className="mt-2 text-sm font-bold">
                      Booking code <span className="select-all tracking-wider">{booking.booking_code}</span>
                    </p>
                    <p className="text-sm text-muted">Booked {formatDateTime(booking.booked_at)}</p>
                  </div>

                  <div className="flex shrink-0 items-center justify-between gap-6">
                    <div className="sm:text-right">
                      <p className="font-display text-3xl leading-none">{formatPrice(booking.total_price)}</p>
                      <p className="mt-1 text-sm font-bold text-ink-soft">
                        {booking.tickets} ticket{booking.tickets > 1 ? 's' : ''}
                      </p>
                    </div>
                    {canCancel(booking) && (
                      <Button variant="secondary" onClick={() => setCancelling(booking)} aria-label={`Cancel booking ${booking.id}`}>
                        Cancel
                      </Button>
                    )}
                  </div>
                </div>
              </li>
            )
          })}
        </ul>
      )}

      {cancelling && (
        <ConfirmDialog
          title="Cancel this booking?"
          message={`${cancelling.tickets} ticket${cancelling.tickets > 1 ? 's' : ''} for “${cancelling.event.name}” will be released and the booking marked as cancelled. This can’t be undone.`}
          confirmLabel="Yes, cancel booking"
          danger
          onConfirm={confirmCancel}
          onClose={() => setCancelling(null)}
        />
      )}
    </div>
  )
}
