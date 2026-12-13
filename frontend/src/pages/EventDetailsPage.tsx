import { CalendarDays, MapPin, Minus, Plus, Ticket } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { getErrorMessage } from '../services/api'
import { bookEvent } from '../services/bookingApi'
import { getUpcomingEvents } from '../services/eventApi'
import type { EventItem } from '../types/api'
import { formatDateTime, formatPaise } from '../utils/format'

export function EventDetailsPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { isAuthenticated } = useAuth()
  const [event, setEvent] = useState<EventItem | null>(null)
  const [tickets, setTickets] = useState(1)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(() => {
    setLoading(true)
    getUpcomingEvents()
      .then((events) => setEvent(events.find((item) => item.id === Number(id)) || null))
      .catch((error) => setError(getErrorMessage(error, 'Unable to load event')))
      .finally(() => setLoading(false))
  }, [id])

  const submit = async (formEvent: FormEvent) => {
    formEvent.preventDefault()
    if (!isAuthenticated) {
      navigate('/login', { state: { from: { pathname: `/events/${id}` } } })
      return
    }
    if (!event) return
    setError('')
    setSuccess('')
    setBusy(true)
    try {
      const booking = await bookEvent(event.id, tickets)
      setSuccess(`Booking confirmed! ${booking.tickets} ticket(s) booked for ${formatPaise(booking.totalPricePaise)}.`)
      setEvent({ ...event, seatsAvailable: event.seatsAvailable - tickets })
    } catch (error) {
      setError(getErrorMessage(error, 'Unable to complete booking'))
    } finally {
      setBusy(false)
    }
  }

  if (loading) return <main className="mx-auto max-w-5xl px-4 py-10"><div className="h-96 animate-pulse rounded-3xl bg-slate-200" /></main>
  if (!event) return (
    <main className="mx-auto max-w-5xl px-4 py-16 text-center">
      <h1 className="text-2xl font-bold text-slate-900">Event not found</h1>
      <p className="mt-2 text-slate-500">This event may be in the past or is no longer available.</p>
      <Link to="/" className="mt-5 inline-block rounded-lg bg-indigo-600 px-4 py-2 text-sm font-bold text-white">Back to events</Link>
    </main>
  )

  const started = new Date(event.dateTime) <= new Date()
  const maxTickets = Math.max(1, event.seatsAvailable)

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <Link to="/" className="text-sm font-semibold text-indigo-700">← Back to events</Link>
      <div className="mt-5 grid gap-6 lg:grid-cols-[1fr_340px]">
        <article className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
          <div className="h-44 bg-slate-900 px-7 py-8 text-white sm:h-56">
            <span className="rounded-full bg-indigo-500 px-3 py-1 text-xs font-bold">{event.category}</span>
            <h1 className="mt-8 max-w-xl text-3xl font-bold sm:text-4xl">{event.name}</h1>
          </div>
          <div className="p-6 sm:p-8">
            <div className="grid gap-4 sm:grid-cols-2">
              <p className="flex items-start gap-3 text-sm text-slate-600"><CalendarDays className="mt-0.5 text-indigo-500" size={20} /><span><b className="block text-slate-900">Date and time</b>{formatDateTime(event.dateTime)}</span></p>
              <p className="flex items-start gap-3 text-sm text-slate-600"><MapPin className="mt-0.5 text-indigo-500" size={20} /><span><b className="block text-slate-900">Venue</b>{event.venue}</span></p>
            </div>
            <div className="mt-6 flex flex-wrap gap-3 border-t border-slate-100 pt-6">
              <span className="rounded-lg bg-slate-100 px-3 py-2 text-sm font-semibold text-slate-700">Code: {event.eventCode}</span>
              <span className="rounded-lg bg-slate-100 px-3 py-2 text-sm font-semibold text-slate-700">{event.seatsAvailable} seats available</span>
            </div>
          </div>
        </article>
        <aside className="h-fit rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <p className="text-sm text-slate-500">Ticket price</p>
          <p className="mt-1 text-3xl font-bold text-slate-900">{formatPaise(event.ticketPricePaise)}</p>
          {error && <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>}
          {success && <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{success}</div>}
          <form onSubmit={submit} className="mt-5">
            <label className="text-sm font-bold text-slate-700">Number of tickets</label>
            <div className="mt-2 flex items-center justify-between rounded-lg border border-slate-300 p-1">
              <button type="button" disabled={tickets <= 1} onClick={() => setTickets(tickets - 1)} className="rounded-md p-2 text-slate-600 hover:bg-slate-100 disabled:opacity-30"><Minus size={18} /></button>
              <span className="font-bold text-slate-900">{tickets}</span>
              <button type="button" disabled={tickets >= maxTickets || started} onClick={() => setTickets(tickets + 1)} className="rounded-md p-2 text-slate-600 hover:bg-slate-100 disabled:opacity-30"><Plus size={18} /></button>
            </div>
            <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-5">
              <span className="text-sm text-slate-500">Estimated total</span>
              <span className="text-xl font-bold text-slate-900">{formatPaise(event.ticketPricePaise * tickets)}</span>
            </div>
            <button disabled={busy || started || event.seatsAvailable < 1} className="mt-5 flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 py-3 text-sm font-bold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50">
              <Ticket size={17} />{started ? 'Event has started' : event.seatsAvailable < 1 ? 'Sold out' : busy ? 'Booking...' : 'Confirm booking'}
            </button>
          </form>
        </aside>
      </div>
    </main>
  )
}
