import { useCallback, useEffect, useState } from 'react'
import * as api from '../api'
import AddSeatsModal from '../components/AddSeatsModal'
import ConfirmDialog from '../components/ConfirmDialog'
import EventFormModal from '../components/EventFormModal'
import { PlusIcon } from '../components/icons'
import { Button, EmptyState, ErrorBanner, PageLoader } from '../components/ui'
import { useToast } from '../context/ToastContext'
import { CATEGORY_STYLES, formatDateTime, formatPrice, isSoldOut } from '../lib/eventStatus'

export default function AdminPage() {
  const toast = useToast()
  const [events, setEvents] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  // Only one dialog is open at a time: { type: 'form' | 'seats' | 'delete', event? }
  const [dialog, setDialog] = useState(null)

  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let ignore = false
    api
      .listEvents()
      .then((data) => !ignore && setEvents(data))
      .catch((err) => !ignore && setError(err.message))
      .finally(() => !ignore && setLoading(false))
    return () => {
      ignore = true
    }
  }, [reloadKey])

  // Re-fetch after any change (and on "Try again"): show the spinner and re-run the effect above.
  const load = useCallback(() => {
    setLoading(true)
    setError('')
    setReloadKey((key) => key + 1)
  }, [])

  const close = () => setDialog(null)

  function handleSaved(saved, wasEditing) {
    toast.success(`Event “${saved.name}” ${wasEditing ? 'updated' : 'created'}.`)
    close()
    load()
  }

  function handleSeatsAdded(updated, amount) {
    toast.success(`Added ${amount} seats to “${updated.name}”.`)
    close()
    load()
  }

  async function handleDelete() {
    await api.deleteEvent(dialog.event.id) // errors (e.g. active bookings) show inside the dialog
    toast.success(`Event “${dialog.event.name}” deleted.`)
    close()
    load()
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-5xl uppercase leading-none">Manage events</h1>
          <p className="mt-2 text-muted">Create, edit and remove events, and top up seats.</p>
        </div>
        <Button onClick={() => setDialog({ type: 'form' })}>
          <PlusIcon />
          Add event
        </Button>
      </div>

      <ErrorBanner message={error} onRetry={load} />

      {loading ? (
        <PageLoader label="Loading events..." />
      ) : !error && events.length === 0 ? (
        <EmptyState
          title="No upcoming events"
          message="Create the first event to get started."
          action={<Button onClick={() => setDialog({ type: 'form' })}>Add event</Button>}
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-line bg-white">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm max-md:block md:min-w-[56rem]">
              <thead className="bg-ink text-sm text-white max-md:hidden">
                <tr>
                  <th className="px-5 py-3">Event</th>
                  <th className="px-5 py-3">Category</th>
                  <th className="px-5 py-3">When</th>
                  <th className="px-5 py-3">Price</th>
                  <th className="px-5 py-3">Seats</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line max-md:block">
                {events.map((event) => {
                  const category = CATEGORY_STYLES[event.category]
                  return (
                    <tr key={event.id} className="hover:bg-ground max-md:flex max-md:flex-wrap max-md:items-center max-md:gap-x-4 max-md:gap-y-2 max-md:p-4">
                      <td className="max-md:w-full md:px-5 md:py-4">
                        <p className="font-bold">{event.name}</p>
                        <p className="text-xs text-muted">
                          {event.event_code} · {event.venue}
                        </p>
                      </td>
                      <td className="md:px-5 md:py-4">
                        <span className={`cat-${event.category} rounded-full bg-(--band) px-2.5 py-1 text-xs font-bold text-white`}>{category.label}</span>
                      </td>
                      <td className="text-ink-soft md:px-5 md:py-4">{formatDateTime(event.starts_at)}</td>
                      <td className="font-bold md:px-5 md:py-4">{formatPrice(event.ticket_price)}</td>
                      <td className="md:px-5 md:py-4">
                        <span className={isSoldOut(event) ? 'font-bold text-danger' : 'text-ink-soft'}>
                          {isSoldOut(event) ? 'Sold out' : event.seats_available}
                        </span>
                        {!isSoldOut(event) && <span className="text-ink-soft md:hidden"> seats</span>}
                      </td>
                      <td className="max-md:w-full md:px-5 md:py-4">
                        <div className="flex gap-2 md:justify-end">
                          <Button variant="secondary" className="!px-3" onClick={() => setDialog({ type: 'seats', event })} aria-label={`Add seats to ${event.name}`}>
                            Add seats
                          </Button>
                          <Button variant="secondary" className="!px-3" onClick={() => setDialog({ type: 'form', event })} aria-label={`Edit ${event.name}`}>
                            Edit
                          </Button>
                          <Button variant="dangerOutline" className="ml-auto !px-3 md:ml-4" onClick={() => setDialog({ type: 'delete', event })} aria-label={`Delete ${event.name}`}>
                            Delete
                          </Button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {dialog?.type === 'form' && <EventFormModal event={dialog.event ?? null} onClose={close} onSaved={handleSaved} />}
      {dialog?.type === 'seats' && <AddSeatsModal event={dialog.event} onClose={close} onAdded={handleSeatsAdded} />}
      {dialog?.type === 'delete' && (
        <ConfirmDialog
          title="Delete this event?"
          message={`“${dialog.event.name}” will be permanently removed. Events that have bookings can’t be deleted.`}
          confirmLabel="Delete event"
          danger
          onConfirm={handleDelete}
          onClose={close}
        />
      )}
    </div>
  )
}
