// One function per endpoint in docs/api-contract.md. Components never call fetch directly.
import { request } from './client'

export { ApiError } from './errors'
export { isMockMode, setUnauthorizedHandler } from './client'

// ---- Auth -------------------------------------------------------------------
export const register = ({ name, email, password }) =>
  request('POST', '/api/auth/register', { body: { name, email, password }, auth: false })

export const login = ({ email, password }) =>
  request('POST', '/api/auth/login', { body: { email, password }, auth: false })

// ---- Events -----------------------------------------------------------------
export const listEvents = () => request('GET', '/api/events')

/** Empty/undefined filters are dropped so the query string only has real criteria. */
export function searchEvents(filters = {}) {
  const params = new URLSearchParams()
  Object.entries(filters).forEach(([key, value]) => {
    if (value !== '' && value !== null && value !== undefined) params.set(key, value)
  })
  return request('GET', `/api/events/search?${params.toString()}`)
}

export const createEvent = (event) => request('POST', '/api/events', { body: event })
export const updateEvent = (id, event) => request('PUT', `/api/events/${id}`, { body: event })
export const deleteEvent = (id) => request('DELETE', `/api/events/${id}`)
export const addSeats = (id, seats) =>
  request('POST', `/api/events/${id}/add-seats`, { body: { seats } })

// ---- Bookings ---------------------------------------------------------------
export const bookEvent = (id, tickets) =>
  request('POST', `/api/events/${id}/book`, { body: { tickets } })

export const listMyBookings = () => request('GET', '/api/bookings/me')
export const cancelBooking = (id) => request('POST', `/api/bookings/${id}/cancel`)
