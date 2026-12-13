import { api } from './api'
import type { EventFilters, EventItem } from '../types/api'

export async function getUpcomingEvents(): Promise<EventItem[]> {
  const { data } = await api.get<{ events: EventItem[] }>('/api/events')
  return data.events
}

export async function searchEvents(filters: EventFilters): Promise<EventItem[]> {
  const { data } = await api.get<{ events: EventItem[] }>('/api/events/search', { params: filters })
  return data.events
}

export async function createEvent(payload: {
  eventCode: string
  name: string
  venue: string
  category: string
  dateTime: string
  ticketPricePaise: number
  seatsAvailable: number
}) {
  const { data } = await api.post<{ event: EventItem }>('/api/events', payload)
  return data.event
}

export async function updateEvent(id: number, payload: Record<string, string | number>) {
  const { data } = await api.put<{ event: EventItem }>(`/api/events/${id}`, payload)
  return data.event
}

export async function deleteEvent(id: number) {
  await api.delete(`/api/events/${id}`)
}

export async function addSeats(id: number, additionalSeats: number) {
  const { data } = await api.post<{ event: EventItem }>(`/api/events/${id}/add-seats`, { additionalSeats })
  return data.event
}

