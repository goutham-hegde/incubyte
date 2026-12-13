import { useCallback, useEffect, useState } from 'react'
import * as api from '../api'
import BookModal from '../components/BookModal'
import CategoryTabs from '../components/CategoryTabs'
import EventCard from '../components/EventCard'
import SearchFilters from '../components/SearchFilters'
import { Button, EmptyState, ErrorBanner, PageLoader } from '../components/ui'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { CATEGORY_STYLES, formatPrice } from '../lib/eventStatus'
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
    toast.success(`Booked ${booking.tickets} ticket${booking.tickets > 1 ? 's' : ''} for ${booking.event.name} · ${formatPrice(booking.total_price)} · code ${booking.booking_code}`)
    reload()
  }

  // A category tab on its own gets its own heading; any typed filter makes it a search.
  const { category, ...typed } = filters
  const heading = hasActiveFilters(typed)
    ? 'Search results'
    : category
      ? `${CATEGORY_STYLES[category].label} events`
      : 'Upcoming events'

  return (
    <>
      <section className="on-ink bg-ink text-white">
        <div className="mx-auto max-w-7xl px-4 pb-10 pt-6 sm:px-6 lg:px-8">
          <h1 className="font-display text-5xl uppercase leading-[0.95] sm:text-7xl">Hi {user.name.split(' ')[0]}, what’s the plan?</h1>
          <p className="mt-3 max-w-xl text-shell-soft">Browse upcoming events, filter by what you love, and grab your tickets before they’re gone.</p>
        </div>
      </section>

      <div className="mx-auto max-w-7xl space-y-5 px-4 py-6 sm:px-6 lg:px-8">
        <CategoryTabs selected={filters.category} onSelect={(value) => setFilters((current) => ({ ...current, category: value }))} />

        <SearchFilters filters={filters} onChange={setFilters} onClear={() => setFilters(EMPTY_FILTERS)} />

        <section aria-live="polite" className="pt-3">
          <div className="mb-4 flex items-end justify-between gap-4">
            <h2 className="font-display text-4xl uppercase leading-none">{heading}</h2>
            {!loading && !error && <span className="text-sm font-semibold text-muted">{events.length} found</span>}
          </div>

        <ErrorBanner message={error} onRetry={reload} />

        {loading ? (
          <PageLoader label="Finding events..." />
        ) : !error && events.length === 0 ? (
          <EmptyState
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
      </div>

      {bookingEvent && <BookModal event={bookingEvent} onClose={() => setBookingEvent(null)} onBooked={handleBooked} />}
    </>
  )
}
