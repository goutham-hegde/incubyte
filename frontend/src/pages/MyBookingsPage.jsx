import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import * as api from '../api'
import ConfirmDialog from '../components/ConfirmDialog'
import { Button, EmptyState, ErrorBanner, PageLoader } from '../components/ui'
import { useToast } from '../context/ToastContext'
import { canCancel, formatDateTime, formatPrice, hasStarted } from '../lib/eventStatus'

function StatusBadge({ booking }) {
  if (booking.status === 'cancelled') {
    return <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-bold uppercase text-slate-500">Cancelled</span>
  }
  if (hasStarted(booking.event)) {
    return <span className="rounded-full bg-sky-100 px-2.5 py-1 text-xs font-bold uppercase text-sky-700">Event started</span>
  }
  return <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-bold uppercase text-emerald-700">Confirmed</span>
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
        <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">My bookings</h1>
        <p className="mt-1 text-slate-500">Every ticket you’ve booked, in one place.</p>
      </div>

      <ErrorBanner message={error} onRetry={load} />

      {loading ? (
        <PageLoader label="Loading your bookings..." />
      ) : !error && bookings.length === 0 ? (
        <EmptyState
          icon="🎟️"
          title="No bookings yet"
          message="When you book an event it will show up here."
          action={
            <Link to="/">
              <Button>Browse events</Button>
            </Link>
          }
        />
      ) : (
        <ul className="space-y-4">
          {bookings.map((booking) => (
            <li key={booking.id} className={`rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200 ${booking.status === 'cancelled' ? 'opacity-70' : ''}`}>
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-lg font-bold text-slate-900">{booking.event.name}</h2>
                    <StatusBadge booking={booking} />
                  </div>
                  <p className="text-sm text-slate-600">
                    📅 {formatDateTime(booking.event.starts_at)} · 📍 {booking.event.venue}
                  </p>
                  <p className="text-xs text-slate-400">
                    Booking #{booking.id} · booked {formatDateTime(booking.booked_at)}
                  </p>
                </div>

                <div className="flex items-center justify-between gap-6 sm:flex-col sm:items-end sm:gap-2">
                  <div className="sm:text-right">
                    <p className="text-xl font-extrabold text-slate-900">{formatPrice(booking.total_price)}</p>
                    <p className="text-xs text-slate-500">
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
          ))}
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
