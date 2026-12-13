import { Search, SlidersHorizontal, X } from 'lucide-react'
import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { EventCard } from '../components/EventCard'
import { getErrorMessage } from '../services/api'
import { getUpcomingEvents, searchEvents } from '../services/eventApi'
import type { EventFilters, EventItem } from '../types/api'

export function HomePage() {
  const [events, setEvents] = useState<EventItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [filters, setFilters] = useState<EventFilters>({})

  const load = async (activeFilters: EventFilters = {}) => {
    setLoading(true)
    setError('')
    try {
      const hasFilters = Object.values(activeFilters).some((value) => value !== undefined && value !== '')
      setEvents(hasFilters ? await searchEvents(activeFilters) : await getUpcomingEvents())
    } catch (error) {
      setError(getErrorMessage(error, 'Unable to load events'))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { void load() }, [])

  const categories = useMemo(() => [...new Set(events.map((event) => event.category))].sort(), [events])

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const cleaned: EventFilters = {
      name: filters.name?.trim() || undefined,
      venue: filters.venue?.trim() || undefined,
      category: filters.category?.trim() || undefined,
      startDate: filters.startDate ? new Date(filters.startDate).toISOString() : undefined,
      endDate: filters.endDate ? new Date(filters.endDate).toISOString() : undefined,
      minPricePaise: filters.minPricePaise,
      maxPricePaise: filters.maxPricePaise,
    }
    setFilters(cleaned)
    void load(cleaned)
  }

  const clearFilters = () => {
    setFilters({})
    setFiltersOpen(false)
    void load()
  }

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <section className="rounded-3xl bg-slate-900 px-6 py-10 text-white sm:px-10">
        <p className="text-sm font-bold uppercase tracking-widest text-indigo-300">Upcoming experiences</p>
        <h1 className="mt-3 max-w-2xl text-3xl font-bold sm:text-5xl">Find an event worth showing up for.</h1>
        <p className="mt-4 max-w-xl text-slate-300">Browse live events, compare seats and ticket prices, and reserve your spot.</p>
      </section>

      <form onSubmit={submit} className="mt-6 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex gap-2">
          <label className="relative flex-1">
            <Search size={18} className="absolute left-3 top-3 text-slate-400" />
            <input value={filters.name || ''} onChange={(e) => setFilters({ ...filters, name: e.target.value })} placeholder="Search event name" className="w-full rounded-lg border border-slate-300 py-2.5 pl-10 pr-3 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100" />
          </label>
          <button type="button" onClick={() => setFiltersOpen(!filtersOpen)} className="flex items-center gap-2 rounded-lg border border-slate-300 px-3 text-sm font-semibold text-slate-700 hover:bg-slate-50">
            <SlidersHorizontal size={17} /><span className="hidden sm:inline">Filters</span>
          </button>
          <button className="rounded-lg bg-indigo-600 px-4 text-sm font-bold text-white hover:bg-indigo-700">Search</button>
        </div>
        {filtersOpen && (
          <div className="mt-4 grid gap-3 border-t border-slate-100 pt-4 sm:grid-cols-2 lg:grid-cols-4">
            <input value={filters.venue || ''} onChange={(e) => setFilters({ ...filters, venue: e.target.value })} placeholder="Venue" className="rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            {categories.length > 0 ? (
              <select value={filters.category || ''} onChange={(e) => setFilters({ ...filters, category: e.target.value })} className="rounded-lg border border-slate-300 px-3 py-2 text-sm">
                <option value="">All categories</option>{categories.map((category) => <option key={category}>{category}</option>)}
              </select>
            ) : (
              <input value={filters.category || ''} onChange={(e) => setFilters({ ...filters, category: e.target.value })} placeholder="Category" className="rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            )}
            <input type="datetime-local" value={filters.startDate ? filters.startDate.slice(0, 16) : ''} onChange={(e) => setFilters({ ...filters, startDate: e.target.value ? new Date(e.target.value).toISOString() : undefined })} className="rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            <input type="datetime-local" value={filters.endDate ? filters.endDate.slice(0, 16) : ''} onChange={(e) => setFilters({ ...filters, endDate: e.target.value ? new Date(e.target.value).toISOString() : undefined })} className="rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            <input type="number" min="0" value={filters.minPricePaise ? filters.minPricePaise / 100 : ''} onChange={(e) => setFilters({ ...filters, minPricePaise: e.target.value === '' ? undefined : Math.round(Number(e.target.value) * 100) })} placeholder="Min price (₹)" className="rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            <input type="number" min="0" value={filters.maxPricePaise ? filters.maxPricePaise / 100 : ''} onChange={(e) => setFilters({ ...filters, maxPricePaise: e.target.value === '' ? undefined : Math.round(Number(e.target.value) * 100) })} placeholder="Max price (₹)" className="rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            <button type="button" onClick={clearFilters} className="flex items-center justify-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-600"><X size={16} /> Clear</button>
          </div>
        )}
      </form>

      {error && <div className="mt-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
      {loading ? (
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{[1, 2, 3].map((item) => <div key={item} className="h-72 animate-pulse rounded-2xl bg-slate-200" />)}</div>
      ) : events.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-white py-16 text-center">
          <Search className="mx-auto text-slate-300" size={38} />
          <h2 className="mt-3 font-bold text-slate-800">No upcoming events found</h2>
          <p className="mt-1 text-sm text-slate-500">Try changing or clearing your filters.</p>
        </div>
      ) : (
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{events.map((event) => <EventCard key={event.id} event={event} />)}</div>
      )}
    </main>
  )
}
