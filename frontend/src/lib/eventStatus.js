// Pure helpers that derive UI state from API data (see "What the frontend derives" in the contract).

export const CATEGORIES = ['concert', 'conference', 'sports', 'theatre']

/** Visual identity for each category: label, emoji and Tailwind colour classes. */
export const CATEGORY_STYLES = {
  concert: { label: 'Concert', icon: '🎵', band: 'from-fuchsia-500 to-pink-500', badge: 'bg-fuchsia-100 text-fuchsia-700' },
  conference: { label: 'Conference', icon: '🎤', band: 'from-sky-500 to-indigo-500', badge: 'bg-sky-100 text-sky-700' },
  sports: { label: 'Sports', icon: '⚽', band: 'from-emerald-500 to-teal-500', badge: 'bg-emerald-100 text-emerald-700' },
  theatre: { label: 'Theatre', icon: '🎭', band: 'from-amber-500 to-orange-500', badge: 'bg-amber-100 text-amber-700' },
}

export const LOW_SEATS_THRESHOLD = 10

export const hasStarted = (event, now = new Date()) => new Date(event.starts_at) <= now

export const isSoldOut = (event) => event.seats_available <= 0

export const isLowOnSeats = (event) => !isSoldOut(event) && event.seats_available <= LOW_SEATS_THRESHOLD

/** The Book button is enabled only for events that still have seats and have not started. */
export const canBook = (event, now = new Date()) => !isSoldOut(event) && !hasStarted(event, now)

/** A booking can be cancelled while it is confirmed and its event has not started. */
export const canCancel = (booking, now = new Date()) =>
  booking.status === 'confirmed' && !hasStarted(booking.event, now)

/** Why booking is unavailable (used for the disabled button label), or null when it is available. */
export function bookingBlockedReason(event, now = new Date()) {
  if (hasStarted(event, now)) return 'Started'
  if (isSoldOut(event)) return 'Sold out'
  return null
}

const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })
export const formatPrice = (amount) => money.format(amount)

/** Same maths as the backend: price at booking time multiplied by the ticket count. */
export const bookingTotal = (price, tickets) => Math.round(price * tickets * 100) / 100

const dateTime = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' })
export const formatDateTime = (iso) => dateTime.format(new Date(iso))

/** ISO string -> value accepted by <input type="datetime-local"> (local time). */
export function toLocalInputValue(iso) {
  const date = new Date(iso)
  const pad = (n) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

/** <input type="datetime-local"> value -> ISO string in UTC for the API. */
export const fromLocalInputValue = (value) => new Date(value).toISOString()
