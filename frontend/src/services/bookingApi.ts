import { api } from './api'
import type { Booking } from '../types/api'

export async function bookEvent(eventId: number, tickets: number): Promise<Booking> {
  const { data } = await api.post<{ booking: Booking }>(`/api/events/${eventId}/book`, { tickets })
  return data.booking
}

export async function getMyBookings(): Promise<Booking[]> {
  const { data } = await api.get<{ bookings: Booking[] }>('/api/bookings/me')
  return data.bookings
}

export async function cancelBooking(id: number): Promise<Booking> {
  const { data } = await api.post<{ booking: Booking }>(`/api/bookings/${id}/cancel`)
  return data.booking
}

