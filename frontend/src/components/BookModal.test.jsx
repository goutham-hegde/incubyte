import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import * as api from '../api'
import BookModal from './BookModal'

vi.mock('../api', () => ({ bookEvent: vi.fn() }))

const event = {
  id: 7,
  event_code: 'CONC-001',
  name: 'Sunset Live',
  venue: 'Beach Arena',
  category: 'concert',
  starts_at: '2026-12-31T18:30:00Z',
  ticket_price: 50,
  seats_available: 5,
}

function setup() {
  const onClose = vi.fn()
  const onBooked = vi.fn()
  render(<BookModal event={event} onClose={onClose} onBooked={onBooked} />)
  return { onClose, onBooked }
}

describe('<BookModal />', () => {
  beforeEach(() => vi.clearAllMocks())

  it('starts with one ticket and shows the total', () => {
    setup()
    expect(screen.getByLabelText('Number of tickets')).toHaveValue(1)
    expect(screen.getByTestId('booking-total')).toHaveTextContent('$50.00')
  })

  it('updates the total when the ticket count changes', async () => {
    setup()
    await userEvent.click(screen.getByRole('button', { name: /increase tickets/i }))
    await userEvent.click(screen.getByRole('button', { name: /increase tickets/i }))
    expect(screen.getByTestId('booking-total')).toHaveTextContent('$150.00')
  })

  it('cannot go above the seats available or below one', async () => {
    setup()
    expect(screen.getByRole('button', { name: /decrease tickets/i })).toBeDisabled()
    const input = screen.getByLabelText('Number of tickets')
    await userEvent.clear(input)
    await userEvent.type(input, '5')
    expect(screen.getByRole('button', { name: /increase tickets/i })).toBeDisabled()
  })

  it('books the chosen number of tickets', async () => {
    const booking = { id: 1, tickets: 2 }
    api.bookEvent.mockResolvedValue(booking)
    const { onBooked } = setup()

    await userEvent.click(screen.getByRole('button', { name: /increase tickets/i }))
    await userEvent.click(screen.getByRole('button', { name: /confirm booking/i }))

    await waitFor(() => expect(onBooked).toHaveBeenCalledWith(booking))
    expect(api.bookEvent).toHaveBeenCalledWith(7, 2)
  })

  it('does not call the API for an invalid ticket count', async () => {
    setup()
    const input = screen.getByLabelText('Number of tickets')
    await userEvent.clear(input)
    await userEvent.type(input, '9')
    await userEvent.click(screen.getByRole('button', { name: /confirm booking/i }))

    expect(api.bookEvent).not.toHaveBeenCalled()
    expect(screen.getByRole('alert')).toHaveTextContent(/between 1 and 5/i)
  })

  it('shows the server error and stays open when booking fails', async () => {
    api.bookEvent.mockRejectedValue(new Error('Only 1 seat(s) available, but 2 requested'))
    const { onBooked } = setup()

    await userEvent.click(screen.getByRole('button', { name: /confirm booking/i }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Only 1 seat(s) available')
    expect(onBooked).not.toHaveBeenCalled()
    expect(screen.getByRole('button', { name: /confirm booking/i })).toBeEnabled()
  })
})
