import { useState } from 'react'
import * as api from '../api'
import Modal from './Modal'
import { Button, ErrorBanner, Field, Input } from './ui'

/** Admin dialog to add extra seats to an existing event. */
export default function AddSeatsModal({ event, onClose, onAdded }) {
  const [seats, setSeats] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(submitEvent) {
    submitEvent.preventDefault()
    const amount = Number(seats)
    if (!Number.isInteger(amount) || amount < 1) {
      setError('Enter a whole number of seats, at least 1.')
      return
    }
    setBusy(true)
    setError('')
    try {
      onAdded(await api.addSeats(event.id, amount), amount)
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }

  return (
    <Modal title="Add seats" onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <p className="text-sm text-slate-600">
          <b>{event.name}</b> currently has <b>{event.seats_available}</b> seats available.
        </p>
        <Field label="Seats to add" id="add-seats">
          <Input id="add-seats" type="number" min="1" step="1" autoFocus value={seats} onChange={(e) => setSeats(e.target.value)} placeholder="50" />
        </Field>
        <ErrorBanner message={error} />
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="ghost" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button type="submit" loading={busy}>
            Add seats
          </Button>
        </div>
      </form>
    </Modal>
  )
}
