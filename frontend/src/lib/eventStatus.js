// Pure helpers that derive UI state from API data (see "What the frontend derives" in the contract).

export const CATEGORIES = ['concert', 'conference', 'sports', 'theatre']

/** Display name for each category. The band colour comes from the `cat-<category>` CSS class. */
export const CATEGORY_STYLES = {
  concert: { label: 'Concert', plural: 'Concerts' },
  conference: { label: 'Conference', plural: 'Conferences' },
  sports: { label: 'Sports', plural: 'Sports' },
  theatre: { label: 'Theatre', plural: 'Theatre' },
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

const bandDay = new Intl.DateTimeFormat(undefined, { weekday: 'short', day: 'numeric', month: 'short' })
const bandTime = new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' })

/** Short day as printed on a wristband; the year only appears when it is not this year. */
export function formatBandDay(iso, now = new Date()) {
  const date = new Date(iso)
  const year = date.getFullYear() === now.getFullYear() ? '' : ` ${date.getFullYear()}`
  return `${bandDay.format(date).replace(/,/g, '')}${year}`
}

export const formatBandTime = (iso) => bandTime.format(new Date(iso))

/** ISO string -> value accepted by <input type="datetime-local"> (local time). */
export function toLocalInputValue(iso) {
  const date = new Date(iso)
  const pad = (n) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

/** <input type="datetime-local"> value -> ISO string in UTC for the API. */
export const fromLocalInputValue = (value) => new Date(value).toISOString()
