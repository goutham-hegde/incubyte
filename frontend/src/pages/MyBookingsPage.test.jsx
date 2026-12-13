import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import * as api from '../api'
import MyBookingsPage from './MyBookingsPage'

vi.mock('../api', () => ({ listMyBookings: vi.fn(), cancelBooking: vi.fn() }))
vi.mock('../context/ToastContext', () => ({ useToast: () => ({ success: vi.fn() }) }))

const future = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString()
const booking = (id, status, code) => ({
  id,
  booking_code: code,
  event: { id: 1, event_code: 'CONC-001', name: `Show ${id}`, venue: 'Beach Arena', starts_at: future },
  tickets: 2,
  total_price: 99.98,
  booked_at: new Date().toISOString(),
  status,
})

describe('<MyBookingsPage /> tickets', () => {
  it('shows the booking code and a QR code for a confirmed booking', async () => {
    api.listMyBookings.mockResolvedValue([booking(1, 'confirmed', 'TN-7K3F-9QXM')])
    render(<MyBookingsPage />, { wrapper: MemoryRouter })

    expect(await screen.findByText('TN-7K3F-9QXM')).toBeInTheDocument()
    expect(screen.getByRole('img', { name: 'QR code for booking TN-7K3F-9QXM' })).toBeInTheDocument()
  })

  it('keeps the code but offers no QR code once a booking is cancelled', async () => {
    api.listMyBookings.mockResolvedValue([booking(2, 'cancelled', 'TN-2222-3333')])
    render(<MyBookingsPage />, { wrapper: MemoryRouter })

    expect(await screen.findByText('TN-2222-3333')).toBeInTheDocument()
    expect(screen.queryByRole('img', { name: /qr code/i })).not.toBeInTheDocument()
  })
})
