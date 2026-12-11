import { useState } from 'react'
import * as api from '../api'
import { CATEGORIES, CATEGORY_STYLES, fromLocalInputValue, toLocalInputValue } from '../lib/eventStatus'
import Modal from './Modal'
import { Button, ErrorBanner, Field, Input, Select } from './ui'

const BLANK = { event_code: '', name: '', venue: '', category: 'concert', starts_at: '', ticket_price: '', seats_available: '' }

/** Admin form used for both "Add event" (event = null) and "Edit event". */
export default function EventFormModal({ event = null, onClose, onSaved }) {
  const editing = Boolean(event)
  const [form, setForm] = useState(
    editing ? { ...event, starts_at: toLocalInputValue(event.starts_at) } : BLANK,
  )
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value })

  async function handleSubmit(submitEvent) {
    submitEvent.preventDefault()
    setBusy(true)
    setError('')
    const payload = {
      event_code: form.event_code.trim(),
      name: form.name.trim(),
      venue: form.venue.trim(),
      category: form.category,
      starts_at: fromLocalInputValue(form.starts_at),
      ticket_price: Number(form.ticket_price),
      seats_available: Number(form.seats_available),
    }
    try {
      const saved = editing ? await api.updateEvent(event.id, payload) : await api.createEvent(payload)
      onSaved(saved, editing)
    } catch (err) {
      setError(err.message) // e.g. 409 duplicate event code
      setBusy(false)
    }
  }

  return (
    <Modal title={editing ? 'Edit event' : 'Add a new event'} onClose={onClose} widthClass="max-w-xl">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Event code" id="ev-code" hint="Must be unique.">
            <Input id="ev-code" required value={form.event_code} onChange={set('event_code')} placeholder="CONC-2026-001" />
          </Field>
          <Field label="Category" id="ev-category">
            <Select id="ev-category" value={form.category} onChange={set('category')}>
              {CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {CATEGORY_STYLES[category].label}
                </option>
              ))}
            </Select>
          </Field>
        </div>
        <Field label="Event name" id="ev-name">
          <Input id="ev-name" required value={form.name} onChange={set('name')} placeholder="Sunset Live" />
        </Field>
        <Field label="Venue" id="ev-venue">
          <Input id="ev-venue" required value={form.venue} onChange={set('venue')} placeholder="Beach Arena" />
        </Field>
        <Field label="Date & time" id="ev-start">
          <Input id="ev-start" type="datetime-local" required value={form.starts_at} onChange={set('starts_at')} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Ticket price" id="ev-price">
            <Input id="ev-price" type="number" required min="0" step="0.01" value={form.ticket_price} onChange={set('ticket_price')} />
          </Field>
          <Field label="Seats available" id="ev-seats">
            <Input id="ev-seats" type="number" required min="0" step="1" value={form.seats_available} onChange={set('seats_available')} />
          </Field>
        </div>

        <ErrorBanner message={error} />

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="ghost" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button type="submit" loading={busy}>
            {editing ? 'Save changes' : 'Create event'}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
