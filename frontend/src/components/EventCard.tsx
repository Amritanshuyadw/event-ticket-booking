import { CalendarDays, MapPin, Ticket } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { EventItem } from '../types/api'
import { formatDateTime, formatPaise } from '../utils/format'

export function EventCard({ event }: { event: EventItem }) {
  return (
    <article className="group overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg">
      <div className="h-2 bg-indigo-600" />
      <div className="p-5">
        <div className="flex items-start justify-between gap-3">
          <span className="rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-bold text-indigo-700">{event.category}</span>
          <span className="text-xs font-semibold text-slate-400">{event.eventCode}</span>
        </div>
        <h2 className="mt-4 line-clamp-2 text-xl font-bold text-slate-900">{event.name}</h2>
        <div className="mt-4 space-y-2 text-sm text-slate-600">
          <p className="flex items-center gap-2"><CalendarDays size={16} className="text-indigo-500" />{formatDateTime(event.dateTime)}</p>
          <p className="flex items-center gap-2"><MapPin size={16} className="text-indigo-500" />{event.venue}</p>
          <p className="flex items-center gap-2"><Ticket size={16} className="text-indigo-500" />{event.seatsAvailable} seats available</p>
        </div>
        <div className="mt-5 flex items-end justify-between border-t border-slate-100 pt-4">
          <div>
            <p className="text-xs text-slate-500">From</p>
            <p className="text-lg font-bold text-slate-900">{formatPaise(event.ticketPricePaise)}</p>
          </div>
          <Link to={`/events/${event.id}`} className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700">View & Book</Link>
        </div>
      </div>
    </article>
  )
}
