import { CalendarDays, Ticket } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { getErrorMessage } from '../services/api'
import { cancelBooking, getMyBookings } from '../services/bookingApi'
import type { Booking } from '../types/api'
import { formatDateTime, formatPaise } from '../utils/format'

export function MyBookingsPage() {
  const [bookings, setBookings] = useState<Booking[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [selected, setSelected] = useState<Booking | null>(null)
  const [busy, setBusy] = useState(false)

  const load = async () => {
    setLoading(true)
    try {
      setBookings(await getMyBookings())
    } catch (error) {
      setError(getErrorMessage(error, 'Unable to load bookings'))
    } finally {
      setLoading(false)
    }
  }
  useEffect(() => { void load() }, [])

  const confirmCancel = async () => {
    if (!selected) return
    setBusy(true)
    setError('')
    setSuccess('')
    try {
      const updated = await cancelBooking(selected.id)
      setBookings((current) => current.map((booking) => booking.id === updated.id ? updated : booking))
      setSuccess('Booking cancelled successfully')
      setSelected(null)
    } catch (error) {
      setError(getErrorMessage(error, 'Unable to cancel booking'))
      setSelected(null)
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <h1 className="text-3xl font-bold text-slate-900">My Bookings</h1>
      <p className="mt-2 text-sm text-slate-500">View ticket details and manage your reservations.</p>
      {error && <div className="mt-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
      {success && <div className="mt-5 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{success}</div>}
      {loading ? (
        <div className="mt-6 space-y-4">{[1, 2].map((item) => <div key={item} className="h-44 animate-pulse rounded-2xl bg-slate-200" />)}</div>
      ) : bookings.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-white py-16 text-center">
          <Ticket className="mx-auto text-slate-300" size={38} />
          <h2 className="mt-3 font-bold text-slate-800">No bookings yet</h2>
          <Link to="/" className="mt-4 inline-block rounded-lg bg-indigo-600 px-4 py-2 text-sm font-bold text-white">Explore events</Link>
        </div>
      ) : (
        <div className="mt-6 space-y-4">
          {bookings.map((booking) => {
            const canCancel = booking.status === 'CONFIRMED' && new Date(booking.event.dateTime) > new Date()
            return (
              <article key={booking.id} className="grid gap-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:grid-cols-[1fr_auto]">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-xl font-bold text-slate-900">{booking.event.name}</h2>
                    <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${booking.status === 'CONFIRMED' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>{booking.status}</span>
                  </div>
                  <p className="mt-2 flex items-center gap-2 text-sm text-slate-600"><CalendarDays size={16} />{formatDateTime(booking.event.dateTime)} · {booking.event.venue}</p>
                  <div className="mt-4 grid grid-cols-2 gap-3 border-t border-slate-100 pt-4 text-sm sm:grid-cols-4">
                    <div><p className="text-slate-500">Tickets</p><b className="text-slate-900">{booking.tickets}</b></div>
                    <div><p className="text-slate-500">Price / ticket</p><b className="text-slate-900">{formatPaise(booking.ticketPriceAtBooking)}</b></div>
                    <div><p className="text-slate-500">Total</p><b className="text-slate-900">{formatPaise(booking.totalPricePaise)}</b></div>
                    <div><p className="text-slate-500">Booked on</p><b className="text-slate-900">{formatDateTime(booking.bookedAt)}</b></div>
                  </div>
                </div>
                {canCancel && <button onClick={() => setSelected(booking)} className="h-fit rounded-lg border border-red-200 px-4 py-2 text-sm font-bold text-red-600 hover:bg-red-50">Cancel booking</button>}
              </article>
            )
          })}
        </div>
      )}
      <ConfirmDialog open={Boolean(selected)} title="Cancel this booking?" description="The cancelled status will be saved and the seats will be returned by the backend." confirmLabel="Cancel booking" danger busy={busy} onConfirm={confirmCancel} onClose={() => setSelected(null)} />
    </main>
  )
}
