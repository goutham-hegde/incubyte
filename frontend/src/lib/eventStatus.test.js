import { describe, expect, it } from 'vitest'
import {
  bookingBlockedReason,
  bookingTotal,
  canBook,
  canCancel,
  fromLocalInputValue,
  hasStarted,
  isLowOnSeats,
  isSoldOut,
  toLocalInputValue,
  formatBandDay,
} from './eventStatus'

const NOW = new Date('2026-12-11T12:00:00Z')
const event = (overrides = {}) => ({
  starts_at: '2026-12-20T18:00:00Z',
  seats_available: 20,
  ...overrides,
})

describe('event availability', () => {
  it('allows booking a future event with seats left', () => {
    expect(canBook(event(), NOW)).toBe(true)
    expect(bookingBlockedReason(event(), NOW)).toBeNull()
  })

  it('blocks booking when sold out', () => {
    const soldOut = event({ seats_available: 0 })
    expect(isSoldOut(soldOut)).toBe(true)
    expect(canBook(soldOut, NOW)).toBe(false)
    expect(bookingBlockedReason(soldOut, NOW)).toBe('Sold out')
  })

  it('blocks booking when the event has already started', () => {
    const started = event({ starts_at: '2026-12-11T11:59:00Z' })
    expect(hasStarted(started, NOW)).toBe(true)
    expect(canBook(started, NOW)).toBe(false)
    expect(bookingBlockedReason(started, NOW)).toBe('Started')
  })

  it('treats the exact start moment as started', () => {
    expect(hasStarted(event({ starts_at: NOW.toISOString() }), NOW)).toBe(true)
  })

  it('flags low seat counts but not sold-out events', () => {
    expect(isLowOnSeats(event({ seats_available: 3 }))).toBe(true)
    expect(isLowOnSeats(event({ seats_available: 0 }))).toBe(false)
    expect(isLowOnSeats(event({ seats_available: 50 }))).toBe(false)
  })
})

describe('canCancel', () => {
  const booking = (status, starts_at = '2026-12-20T18:00:00Z') => ({ status, event: { starts_at } })

  it('allows cancelling a confirmed booking before the event starts', () => {
    expect(canCancel(booking('confirmed'), NOW)).toBe(true)
  })

  it('does not allow cancelling an already cancelled booking', () => {
    expect(canCancel(booking('cancelled'), NOW)).toBe(false)
  })

  it('does not allow cancelling after the event has started', () => {
    expect(canCancel(booking('confirmed', '2026-12-01T18:00:00Z'), NOW)).toBe(false)
  })
})

describe('bookingTotal', () => {
  it('multiplies price by tickets and rounds to cents', () => {
    expect(bookingTotal(49.99, 2)).toBe(99.98)
    expect(bookingTotal(0.1, 3)).toBe(0.3)
  })
})

describe('datetime-local conversion', () => {
  it('round-trips an ISO string through the input format', () => {
    const iso = '2026-12-31T18:30:00.000Z'
    expect(fromLocalInputValue(toLocalInputValue(iso))).toBe(iso)
  })
})

describe('wristband date', () => {
  const now = new Date('2026-12-13T12:00:00')

  it('leaves out the year for events this year and keeps it for later years', () => {
    expect(formatBandDay('2026-12-20T12:00:00', now)).not.toMatch(/2026/)
    expect(formatBandDay('2027-01-03T12:00:00', now)).toMatch(/2027/)
  })

  it('carries no time, so it stays on one line', () => {
    expect(formatBandDay('2027-01-03T18:30:00', now)).not.toMatch(/30/)
  })
})
