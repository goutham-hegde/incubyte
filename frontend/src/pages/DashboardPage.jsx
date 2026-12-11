import { useCallback, useEffect, useState } from 'react'
import * as api from '../api'
import BookModal from '../components/BookModal'
import EventCard from '../components/EventCard'
import SearchFilters from '../components/SearchFilters'
import { Button, EmptyState, ErrorBanner, PageLoader } from '../components/ui'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { formatPrice } from '../lib/eventStatus'
import { EMPTY_FILTERS, hasActiveFilters } from '../lib/filters'

const SEARCH_DEBOUNCE_MS = 350

export default function DashboardPage() {
  const { user } = useAuth()
  const toast = useToast()
  const [filters, setFilters] = useState(EMPTY_FILTERS)
  const [events, setEvents] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const [bookingEvent, setBookingEvent] = useState(null)

  // Load events whenever filters change (debounced) or after a booking changes seat counts.
  useEffect(() => {
    let ignore = false // drop responses from outdated requests
    const timer = setTimeout(async () => {
      setLoading(true)
      setError('')
      try {
        const data = hasActiveFilters(filters) ? await api.searchEvents(filters) : await api.listEvents()
        if (!ignore) setEvents(data)
      } catch (err) {
        if (!ignore) setError(err.message)
      } finally {
        if (!ignore) setLoading(false)
      }
    }, SEARCH_DEBOUNCE_MS)
    return () => {
      ignore = true
      clearTimeout(timer)
    }
  }, [filters, reloadKey])

  const reload = useCallback(() => setReloadKey((key) => key + 1), [])

  function handleBooked(booking) {
    setBookingEvent(null)
    toast.success(`Booked ${booking.tickets} ticket${booking.tickets > 1 ? 's' : ''} for ${booking.event.name} · ${formatPrice(booking.total_price)}`)
    reload()
  }

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-600 via-violet-600 to-fuchsia-600 px-6 py-10 text-white shadow-lg sm:px-10">
        <div className="absolute -right-10 -top-10 h-56 w-56 rounded-full bg-white/10 blur-2xl" aria-hidden="true" />
        <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Hi {user.name.split(' ')[0]}, what’s the plan?</h1>
        <p className="mt-2 max-w-xl text-indigo-100">Browse upcoming events, filter by what you love, and grab your tickets before they’re gone.</p>
      </section>

      <SearchFilters filters={filters} onChange={setFilters} onClear={() => setFilters(EMPTY_FILTERS)} />

      <section aria-live="polite">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-xl font-bold text-slate-900">{hasActiveFilters(filters) ? 'Search results' : 'Upcoming events'}</h2>
          {!loading && !error && <span className="text-sm text-slate-500">{events.length} found</span>}
        </div>

        <ErrorBanner message={error} onRetry={reload} />

        {loading ? (
          <PageLoader label="Finding events..." />
        ) : !error && events.length === 0 ? (
          <EmptyState
            icon="🔎"
            title="No events found"
            message={hasActiveFilters(filters) ? 'Try widening your search or clearing the filters.' : 'There are no upcoming events right now. Check back soon!'}
            action={hasActiveFilters(filters) && <Button onClick={() => setFilters(EMPTY_FILTERS)}>Clear filters</Button>}
          />
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {events.map((event) => (
              <EventCard key={event.id} event={event} onBook={setBookingEvent} />
            ))}
          </div>
        )}
      </section>

      {bookingEvent && <BookModal event={bookingEvent} onClose={() => setBookingEvent(null)} onBooked={handleBooked} />}
    </div>
  )
}
