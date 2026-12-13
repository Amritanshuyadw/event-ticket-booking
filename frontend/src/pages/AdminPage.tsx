import { CalendarDays, Pencil, Plus, Search, Trash2 } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { getErrorMessage } from '../services/api'
import { addSeats, createEvent, deleteEvent, getUpcomingEvents, searchEvents, updateEvent } from '../services/eventApi'
import type { EventItem } from '../types/api'
import { formatDateTime, formatPaise, toDateTimeInput } from '../utils/format'

type FormMode = 'create' | 'edit' | null

interface EventForm {
  eventCode: string
  name: string
  venue: string
  category: string
  dateTime: string
  priceRupees: string
  seatsAvailable: string
}

const emptyForm: EventForm = { eventCode: '', name: '', venue: '', category: '', dateTime: '', priceRupees: '', seatsAvailable: '' }

export function AdminPage() {
  const [events, setEvents] = useState<EventItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [query, setQuery] = useState('')
  const [mode, setMode] = useState<FormMode>(null)
  const [form, setForm] = useState<EventForm>(emptyForm)
  const [selected, setSelected] = useState<EventItem | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<EventItem | null>(null)
  const [seatCount, setSeatCount] = useState('1')
  const [busy, setBusy] = useState(false)

  const load = async () => {
    setLoading(true)
    try { setEvents(await getUpcomingEvents()) }
    catch (error) { setError(getErrorMessage(error, 'Unable to load events')) }
    finally { setLoading(false) }
  }
  useEffect(() => { void load() }, [])

  const openCreate = () => { setForm(emptyForm); setSelected(null); setMode('create') }
  const openEdit = (event: EventItem) => {
    setSelected(event)
    setForm({
      eventCode: event.eventCode,
      name: event.name,
      venue: event.venue,
      category: event.category,
      dateTime: toDateTimeInput(event.dateTime),
      priceRupees: (event.ticketPricePaise / 100).toFixed(2),
      seatsAvailable: String(event.seatsAvailable),
    })
    setMode('edit')
  }

  const submitForm = async (formEvent: FormEvent) => {
    formEvent.preventDefault()
    setBusy(true)
    setError('')
    setSuccess('')
    const price = Math.round(Number(form.priceRupees) * 100)
    try {
      if (mode === 'create') {
        await createEvent({
          eventCode: form.eventCode.trim(),
          name: form.name.trim(),
          venue: form.venue.trim(),
          category: form.category.trim(),
          dateTime: new Date(form.dateTime).toISOString(),
          ticketPricePaise: price,
          seatsAvailable: Number(form.seatsAvailable),
        })
        setSuccess('Event created successfully')
      } else if (mode === 'edit' && selected) {
        await updateEvent(selected.id, {
          eventCode: form.eventCode.trim(),
          name: form.name.trim(),
          venue: form.venue.trim(),
          category: form.category.trim(),
          dateTime: new Date(form.dateTime).toISOString(),
          ticketPricePaise: price,
          seatsAvailable: Number(form.seatsAvailable),
        })
        setSuccess('Event updated successfully')
      }
      setMode(null)
      setSelected(null)
      await load()
    } catch (error) {
      setError(getErrorMessage(error, 'Unable to save event'))
    } finally {
      setBusy(false)
    }
  }

  const search = async (formEvent: FormEvent) => {
    formEvent.preventDefault()
    setLoading(true)
    setError('')
    try { setEvents(query.trim() ? await searchEvents({ name: query.trim() }) : await getUpcomingEvents()) }
    catch (error) { setError(getErrorMessage(error, 'Unable to search events')) }
    finally { setLoading(false) }
  }

  const confirmDelete = async () => {
    if (!deleteTarget) return
    setBusy(true)
    setError('')
    try {
      await deleteEvent(deleteTarget.id)
      setSuccess('Event deleted successfully')
      setDeleteTarget(null)
      await load()
    } catch (error) {
      setError(getErrorMessage(error, 'Unable to delete event'))
      setDeleteTarget(null)
    } finally { setBusy(false) }
  }

  const confirmAddSeats = async () => {
    if (!selected) return
    setBusy(true)
    setError('')
    try {
      const updated = await addSeats(selected.id, Number(seatCount))
      setEvents((current) => current.map((event) => event.id === updated.id ? updated : event))
      setSuccess('Seats added successfully')
      setSelected(null)
    } catch (error) {
      setError(getErrorMessage(error, 'Unable to add seats'))
    } finally { setBusy(false) }
  }

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><p className="text-sm font-bold text-indigo-600">Administration</p><h1 className="mt-1 text-3xl font-bold text-slate-900">Event Management</h1></div>
        <button onClick={openCreate} className="flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-indigo-700"><Plus size={17} /> Create event</button>
      </div>
      {error && <div className="mt-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
      {success && <div className="mt-5 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{success}</div>}
      <form onSubmit={search} className="mt-6 flex gap-2">
        <label className="relative flex-1"><Search size={17} className="absolute left-3 top-3 text-slate-400" /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search upcoming event names" className="w-full rounded-lg border border-slate-300 py-2.5 pl-10 pr-3 text-sm" /></label>
        <button className="rounded-lg border border-slate-300 px-4 text-sm font-bold text-slate-700">Search</button>
      </form>
      <div className="mt-5 overflow-hidden rounded-2xl border border-slate-200 bg-white">
        {loading ? <div className="p-8 text-center text-sm text-slate-500">Loading events...</div> : events.length === 0 ? <div className="p-12 text-center text-sm text-slate-500">No upcoming events found.</div> : (
          <div className="divide-y divide-slate-100">
            {events.map((event) => (
              <div key={event.id} className="grid gap-4 p-5 md:grid-cols-[1fr_auto]">
                <div>
                  <div className="flex items-center gap-2"><h2 className="font-bold text-slate-900">{event.name}</h2><span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-500">{event.eventCode}</span></div>
                  <p className="mt-2 flex items-center gap-2 text-sm text-slate-500"><CalendarDays size={15} />{formatDateTime(event.dateTime)} · {event.venue}</p>
                  <p className="mt-1 text-sm text-slate-500">{event.category} · {formatPaise(event.ticketPricePaise)} · {event.seatsAvailable} seats</p>
                </div>
                <div className="flex items-start gap-2">
                  <button onClick={() => openEdit(event)} className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50" title="Edit event"><Pencil size={17} /></button>
                  <button onClick={() => { setSelected(event); setSeatCount('1') }} className="rounded-lg border border-slate-200 p-2 text-indigo-600 hover:bg-indigo-50" title="Add seats"><Plus size={17} /></button>
                  <button onClick={() => setDeleteTarget(event)} className="rounded-lg border border-red-100 p-2 text-red-600 hover:bg-red-50" title="Delete event"><Trash2 size={17} /></button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {mode && (
        <div className="fixed inset-0 z-40 flex items-center justify-center overflow-y-auto bg-slate-950/40 p-4">
          <form onSubmit={submitForm} className="my-6 w-full max-w-xl rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between"><h2 className="text-xl font-bold text-slate-900">{mode === 'create' ? 'Create event' : 'Edit event'}</h2><button type="button" onClick={() => { setMode(null); setSelected(null) }} className="text-slate-400">×</button></div>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              {[
                ['Event code', 'eventCode', 'EVT-001', 'text'],
                ['Event name', 'name', 'Conference title', 'text'],
                ['Venue', 'venue', 'Venue name', 'text'],
                ['Category', 'category', 'Technology', 'text'],
                ['Event date and time', 'dateTime', '', 'datetime-local'],
                ['Ticket price (₹)', 'priceRupees', '499.00', 'number'],
                ['Available seats', 'seatsAvailable', '100', 'number'],
              ].map(([label, key, placeholder, type]) => (
                <label key={key} className={`text-sm font-semibold text-slate-700 ${key === 'name' || key === 'venue' ? 'sm:col-span-2' : ''}`}>{label}
                  <input required type={type} min={type === 'number' ? '0' : undefined} step={key === 'priceRupees' ? '0.01' : type === 'number' ? '1' : undefined} value={form[key as keyof EventForm]} placeholder={placeholder} onChange={(e) => setForm({ ...form, [key]: e.target.value })} className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-indigo-500" />
                </label>
              ))}
            </div>
            <div className="mt-6 flex justify-end gap-3"><button type="button" onClick={() => { setMode(null); setSelected(null) }} className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold">Cancel</button><button disabled={busy} className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-bold text-white disabled:opacity-60">{busy ? 'Saving...' : 'Save event'}</button></div>
          </form>
        </div>
      )}

      <ConfirmDialog open={Boolean(deleteTarget)} title="Delete this event?" description="The event will be permanently deleted unless it already has bookings." confirmLabel="Delete event" danger busy={busy} onConfirm={confirmDelete} onClose={() => setDeleteTarget(null)} />
      <ConfirmDialog open={Boolean(selected && !mode)} title="Add more seats" description={`Add seats to ${selected?.name || 'this event'}. Enter a positive whole number.`} confirmLabel="Add seats" busy={busy} onConfirm={confirmAddSeats} onClose={() => setSelected(null)}>
        <label className="block text-sm font-semibold text-slate-700">Additional seats
          <input type="number" min="1" step="1" value={seatCount} onChange={(event) => setSeatCount(event.target.value)} className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2.5" />
        </label>
      </ConfirmDialog>
    </main>
  )
}
