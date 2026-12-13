export type UserRole = 'USER' | 'ADMIN'
export type BookingStatus = 'CONFIRMED' | 'CANCELLED'

export interface User {
  id: number
  name: string
  email: string
  role: UserRole
  createdAt: string
}

export interface EventItem {
  id: number
  eventCode: string
  name: string
  venue: string
  category: string
  dateTime: string
  ticketPricePaise: number
  seatsAvailable: number
  createdAt?: string
  updatedAt?: string
}

export interface Booking {
  id: number
  userId: number
  eventId: number
  tickets: number
  ticketPriceAtBooking: number
  totalPricePaise: number
  bookedAt: string
  status: BookingStatus
  updatedAt?: string
  event: EventItem
}

export interface EventFilters {
  name?: string
  venue?: string
  category?: string
  startDate?: string
  endDate?: string
  minPricePaise?: number
  maxPricePaise?: number
}

