/**
 * In-browser stand-in for the FastAPI backend, used by `npm run dev:mock`.
 * It follows docs/api-contract.md (same routes, shapes, status codes and business rules),
 * so the UI can be built and demoed before the real backend exists.
 * Data lives in localStorage; call `resetMockDb()` (or clear storage) to start over.
 *
 * Demo logins:  admin@example.com / admin12345   and   asha@example.com / password123
 */
import { ApiError } from './errors'

const DB_KEY = 'ticketnest.mockdb-codes'
const CATEGORIES = ['concert', 'conference', 'sports', 'theatre']
const DAY = 24 * 60 * 60 * 1000

const iso = (offsetMs) => new Date(Date.now() + offsetMs).toISOString()

function seed() {
  const events = [
    { id: 1, event_code: 'CONC-001', name: 'Sunset Live: Indie Night', venue: 'Beach Arena', category: 'concert', starts_at: iso(3 * DAY), ticket_price: 49.99, seats_available: 120 },
    { id: 2, event_code: 'CONF-001', name: 'DevSummit 2026', venue: 'Tech Park Convention Centre', category: 'conference', starts_at: iso(10 * DAY), ticket_price: 199, seats_available: 40 },
    { id: 3, event_code: 'SPRT-001', name: 'City Derby: United vs Rovers', venue: 'Riverside Stadium', category: 'sports', starts_at: iso(6 * DAY), ticket_price: 35.5, seats_available: 3 },
    { id: 4, event_code: 'THTR-001', name: 'Hamlet - A Modern Retelling', venue: 'Grand Opera House', category: 'theatre', starts_at: iso(14 * DAY), ticket_price: 75, seats_available: 0 },
    { id: 5, event_code: 'CONC-002', name: 'Jazz Under the Stars', venue: 'Rooftop Garden', category: 'concert', starts_at: iso(21 * DAY), ticket_price: 60, seats_available: 80 },
    { id: 6, event_code: 'CONF-002', name: 'AI in Practice Workshop', venue: 'Innovation Hub', category: 'conference', starts_at: iso(30 * DAY), ticket_price: 120, seats_available: 25 },
    // Already started: hidden from the lists, but used by a demo booking (no Cancel button).
    { id: 7, event_code: 'SPRT-000', name: 'Marathon Kick-off', venue: 'Central Park', category: 'sports', starts_at: iso(-2 * DAY), ticket_price: 20, seats_available: 10 },
  ]
  const snapshot = (e) => ({ id: e.id, event_code: e.event_code, name: e.name, venue: e.venue, starts_at: e.starts_at })
  return {
    nextIds: { user: 3, event: 8, booking: 4 },
    users: [
      { id: 1, name: 'Admin', email: 'admin@example.com', password: 'admin12345', role: 'admin' },
      { id: 2, name: 'Asha', email: 'asha@example.com', password: 'password123', role: 'user' },
    ],
    events,
    bookings: [
      { id: 1, booking_code: 'TN-DEM0-0001', user_id: 2, event_id: 1, event: snapshot(events[0]), tickets: 2, total_price: 99.98, booked_at: iso(-1 * DAY), status: 'confirmed' },
      { id: 2, booking_code: 'TN-DEM0-0002', user_id: 2, event_id: 7, event: snapshot(events[6]), tickets: 1, total_price: 20, booked_at: iso(-5 * DAY), status: 'confirmed' },
      { id: 3, booking_code: 'TN-DEM0-0003', user_id: 2, event_id: 2, event: snapshot(events[1]), tickets: 1, total_price: 199, booked_at: iso(-3 * DAY), status: 'cancelled' },
    ],
  }
}

function loadDb() {
  const raw = localStorage.getItem(DB_KEY)
  if (raw) return JSON.parse(raw)
  const db = seed()
  saveDb(db)
  return db
}

const saveDb = (db) => localStorage.setItem(DB_KEY, JSON.stringify(db))

export function resetMockDb() {
  localStorage.removeItem(DB_KEY)
}

// ---- helpers ----------------------------------------------------------------
const fail = (status, message) => {
  throw new ApiError(message, status)
}

const startsInFuture = (event) => new Date(event.starts_at) > new Date()
const money = (n) => Math.round(n * 100) / 100
const publicUser = ({ id, name, email, role }) => ({ id, name, email, role })

function currentUser(db, token) {
  const user = token && db.users.find((u) => `mock-token-${u.id}` === token)
  if (!user) fail(401, 'Not authenticated. Please log in again.')
  return user
}

function requireAdmin(user) {
  if (user.role !== 'admin') fail(403, 'Admin access required')
}

function bookingView(db, booking) {
  const live = db.events.find((e) => e.id === booking.event_id)
  const event = live
    ? { id: live.id, event_code: live.event_code, name: live.name, venue: live.venue, starts_at: live.starts_at }
    : booking.event
  const { user_id: _userId, ...rest } = booking
  return { ...rest, event }
}

/** Validates the create/update body and returns a normalised event (without id). */
function parseEventBody(db, body, ignoreId = null) {
  const required = ['event_code', 'name', 'venue', 'category', 'starts_at', 'ticket_price', 'seats_available']
  const missing = required.filter((k) => body?.[k] === undefined || body[k] === '' || body[k] === null)
  if (missing.length) fail(422, `Missing required field(s): ${missing.join(', ')}`)
  if (!CATEGORIES.includes(body.category)) fail(422, `category must be one of: ${CATEGORIES.join(', ')}`)
  if (Number.isNaN(Date.parse(body.starts_at))) fail(422, 'starts_at must be a valid date and time')
  const price = Number(body.ticket_price)
  if (!(price >= 0)) fail(422, 'ticket_price must be 0 or more')
  const seats = Number(body.seats_available)
  if (!Number.isInteger(seats) || seats < 0) fail(422, 'seats_available must be a whole number, 0 or more')

  const code = String(body.event_code).trim()
  if (db.events.some((e) => e.id !== ignoreId && e.event_code.toLowerCase() === code.toLowerCase())) {
    fail(409, `Event code "${code}" already exists`)
  }
  return {
    event_code: code,
    name: String(body.name).trim(),
    venue: String(body.venue).trim(),
    category: body.category,
    starts_at: new Date(body.starts_at).toISOString(),
    ticket_price: money(price),
    seats_available: seats,
  }
}

function filterEvents(db, q) {
  const text = (key) => (q.get(key) ?? '').trim().toLowerCase()
  const name = text('name')
  const venue = text('venue')
  const category = text('category')
  const start = q.get('start_date') ? new Date(`${q.get('start_date')}T00:00:00`) : null
  const end = q.get('end_date') ? new Date(`${q.get('end_date')}T23:59:59.999`) : null
  const min = q.get('min_price') ? Number(q.get('min_price')) : null
  const max = q.get('max_price') ? Number(q.get('max_price')) : null

  return db.events
    .filter(startsInFuture)
    .filter((e) => !name || e.name.toLowerCase().includes(name))
    .filter((e) => !venue || e.venue.toLowerCase().includes(venue))
    .filter((e) => !category || e.category === category)
    .filter((e) => !start || new Date(e.starts_at) >= start)
    .filter((e) => !end || new Date(e.starts_at) <= end)
    .filter((e) => min === null || e.ticket_price >= min)
    .filter((e) => max === null || e.ticket_price <= max)
    .sort((a, b) => new Date(a.starts_at) - new Date(b.starts_at))
}

// ---- router -----------------------------------------------------------------
export async function mockRequest(method, path, { body, token } = {}) {
  await new Promise((resolve) => setTimeout(resolve, 250)) // feel like a network call
  const db = loadDb()
  const url = new URL(path, 'http://mock.local')
  const route = `${method} ${url.pathname}`
  let match

  // Auth
  if (route === 'POST /api/auth/register') {
    const { name, email, password } = body ?? {}
    if (!name || !email || !password) fail(422, 'name, email and password are required')
    if (String(password).length < 8) fail(422, 'password: must be at least 8 characters')
    if (db.users.some((u) => u.email.toLowerCase() === String(email).toLowerCase())) {
      fail(409, 'An account with this email already exists')
    }
    const user = { id: db.nextIds.user++, name: String(name).trim(), email: String(email).trim(), password, role: 'user' }
    db.users.push(user)
    saveDb(db)
    return publicUser(user)
  }

  if (route === 'POST /api/auth/login') {
    const user = db.users.find((u) => u.email.toLowerCase() === String(body?.email ?? '').toLowerCase())
    if (!user || user.password !== body?.password) fail(401, 'Incorrect email or password')
    return { access_token: `mock-token-${user.id}`, token_type: 'bearer', user: publicUser(user) }
  }

  // Everything below needs a valid token.
  const user = currentUser(db, token)

  if (route === 'GET /api/events') return filterEvents(db, new URLSearchParams())
  if (route === 'GET /api/events/search') return filterEvents(db, url.searchParams)

  if (route === 'POST /api/events') {
    requireAdmin(user)
    const event = { id: db.nextIds.event++, ...parseEventBody(db, body) }
    db.events.push(event)
    saveDb(db)
    return event
  }

  if ((match = url.pathname.match(/^\/api\/events\/(\d+)$/))) {
    const id = Number(match[1])
    const event = db.events.find((e) => e.id === id)
    if (method === 'PUT') {
      requireAdmin(user)
      if (!event) fail(404, 'Event not found')
      Object.assign(event, parseEventBody(db, body, id))
      saveDb(db)
      return event
    }
    if (method === 'DELETE') {
      requireAdmin(user)
      if (!event) fail(404, 'Event not found')
      if (db.bookings.some((b) => b.event_id === id)) {
        fail(409, 'Cannot delete an event that has bookings')
      }
      db.events = db.events.filter((e) => e.id !== id)
      saveDb(db)
      return null
    }
  }

  if ((match = url.pathname.match(/^\/api\/events\/(\d+)\/add-seats$/)) && method === 'POST') {
    requireAdmin(user)
    const event = db.events.find((e) => e.id === Number(match[1]))
    if (!event) fail(404, 'Event not found')
    const seats = body?.seats
    if (!Number.isInteger(seats) || seats < 1) fail(422, 'seats: Input should be a whole number of at least 1')
    event.seats_available += seats
    saveDb(db)
    return event
  }

  if ((match = url.pathname.match(/^\/api\/events\/(\d+)\/book$/)) && method === 'POST') {
    const event = db.events.find((e) => e.id === Number(match[1]))
    if (!event) fail(404, 'Event not found')
    const tickets = body?.tickets
    if (!Number.isInteger(tickets) || tickets < 1) fail(422, 'tickets: Input should be a whole number of at least 1')
    if (!startsInFuture(event)) fail(400, 'This event has already started and can no longer be booked')
    if (tickets > event.seats_available) {
      fail(400, `Only ${event.seats_available} seat(s) available, but ${tickets} requested`)
    }
    event.seats_available -= tickets
    const booking = {
      id: db.nextIds.booking++,
      user_id: user.id,
      event_id: event.id,
      event: { id: event.id, event_code: event.event_code, name: event.name, venue: event.venue, starts_at: event.starts_at },
      tickets,
      total_price: money(event.ticket_price * tickets),
      booking_code: `TN-DEM0-${String(Date.now()).slice(-4)}`,
      booked_at: new Date().toISOString(),
      status: 'confirmed',
    }
    db.bookings.push(booking)
    saveDb(db)
    return bookingView(db, booking)
  }

  if (route === 'GET /api/bookings/me') {
    return db.bookings
      .filter((b) => b.user_id === user.id)
      .sort((a, b) => new Date(b.booked_at) - new Date(a.booked_at))
      .map((b) => bookingView(db, b))
  }

  if ((match = url.pathname.match(/^\/api\/bookings\/(\d+)\/cancel$/)) && method === 'POST') {
    const booking = db.bookings.find((b) => b.id === Number(match[1]))
    if (!booking) fail(404, 'Booking not found')
    if (booking.user_id !== user.id) fail(403, 'You can only cancel your own bookings')
    if (booking.status === 'cancelled') fail(409, 'This booking is already cancelled')
    const event = db.events.find((e) => e.id === booking.event_id)
    if (event && !startsInFuture(event)) fail(400, 'Bookings cannot be cancelled after the event has started')
    if (event) event.seats_available += booking.tickets
    booking.status = 'cancelled'
    saveDb(db)
    return bookingView(db, booking)
  }

  return fail(404, `No mock route for ${route}`)
}
