import { useCallback, useEffect, useState } from 'react'
import * as api from '../api'
import AddSeatsModal from '../components/AddSeatsModal'
import ConfirmDialog from '../components/ConfirmDialog'
import EventFormModal from '../components/EventFormModal'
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
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">Manage events</h1>
          <p className="mt-1 text-slate-500">Create, edit and remove events, and top up seats.</p>
        </div>
        <Button onClick={() => setDialog({ type: 'form' })}>＋ Add event</Button>
      </div>

      <ErrorBanner message={error} onRetry={load} />

      {loading ? (
        <PageLoader label="Loading events..." />
      ) : !error && events.length === 0 ? (
        <EmptyState
          icon="🗓️"
          title="No upcoming events"
          message="Create the first event to get started."
          action={<Button onClick={() => setDialog({ type: 'form' })}>Add event</Button>}
        />
      ) : (
        <div className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[56rem] text-left text-sm">
              <thead className="bg-slate-50 text-xs font-bold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3">Event</th>
                  <th className="px-5 py-3">Category</th>
                  <th className="px-5 py-3">When</th>
                  <th className="px-5 py-3">Price</th>
                  <th className="px-5 py-3">Seats</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {events.map((event) => {
                  const style = CATEGORY_STYLES[event.category]
                  return (
                    <tr key={event.id} className="hover:bg-slate-50/60">
                      <td className="px-5 py-4">
                        <p className="font-semibold text-slate-900">{event.name}</p>
                        <p className="text-xs text-slate-500">
                          {event.event_code} · {event.venue}
                        </p>
                      </td>
                      <td className="px-5 py-4">
                        <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${style.badge}`}>{style.label}</span>
                      </td>
                      <td className="px-5 py-4 text-slate-600">{formatDateTime(event.starts_at)}</td>
                      <td className="px-5 py-4 font-semibold text-slate-900">{formatPrice(event.ticket_price)}</td>
                      <td className="px-5 py-4">
                        <span className={isSoldOut(event) ? 'font-bold text-rose-600' : 'text-slate-700'}>
                          {isSoldOut(event) ? 'Sold out' : event.seats_available}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex justify-end gap-2">
                          <Button variant="secondary" className="!px-3 !py-1.5" onClick={() => setDialog({ type: 'seats', event })} aria-label={`Add seats to ${event.name}`}>
                            + Seats
                          </Button>
                          <Button variant="secondary" className="!px-3 !py-1.5" onClick={() => setDialog({ type: 'form', event })} aria-label={`Edit ${event.name}`}>
                            Edit
                          </Button>
                          <Button variant="danger" className="!px-3 !py-1.5" onClick={() => setDialog({ type: 'delete', event })} aria-label={`Delete ${event.name}`}>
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
          message={`“${dialog.event.name}” will be permanently removed. Events with confirmed bookings can’t be deleted.`}
          confirmLabel="Delete event"
          danger
          onConfirm={handleDelete}
          onClose={close}
        />
      )}
    </div>
  )
}
