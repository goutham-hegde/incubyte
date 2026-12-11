import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import EventCard from './EventCard'

const future = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString()
const past = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()

const baseEvent = {
  id: 1,
  event_code: 'CONC-001',
  name: 'Sunset Live',
  venue: 'Beach Arena',
  category: 'concert',
  starts_at: future,
  ticket_price: 49.99,
  seats_available: 120,
}

describe('<EventCard />', () => {
  it('shows the event details', () => {
    render(<EventCard event={baseEvent} onBook={() => {}} />)
    expect(screen.getByText('Sunset Live')).toBeInTheDocument()
    expect(screen.getByText('Beach Arena')).toBeInTheDocument()
    expect(screen.getByText('$49.99')).toBeInTheDocument()
    expect(screen.getByText('120 seats available')).toBeInTheDocument()
  })

  it('lets the user book an available event', async () => {
    const onBook = vi.fn()
    render(<EventCard event={baseEvent} onBook={onBook} />)

    const button = screen.getByRole('button', { name: /book sunset live/i })
    expect(button).toBeEnabled()
    await userEvent.click(button)
    expect(onBook).toHaveBeenCalledWith(baseEvent)
  })

  it('disables Book when the event is sold out', () => {
    render(<EventCard event={{ ...baseEvent, seats_available: 0 }} onBook={() => {}} />)
    const button = screen.getByRole('button', { name: /book sunset live/i })
    expect(button).toBeDisabled()
    expect(button).toHaveTextContent('Sold out')
  })

  it('disables Book when the event has already started', () => {
    render(<EventCard event={{ ...baseEvent, starts_at: past }} onBook={() => {}} />)
    const button = screen.getByRole('button', { name: /book sunset live/i })
    expect(button).toBeDisabled()
    expect(button).toHaveTextContent('Started')
  })

  it('warns when only a few seats are left', () => {
    render(<EventCard event={{ ...baseEvent, seats_available: 3 }} onBook={() => {}} />)
    expect(screen.getByText('Only 3 left!')).toBeInTheDocument()
  })
})
