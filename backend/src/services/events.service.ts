
import { prisma } from "../config/prisma.js";

export interface CreateEventInput {
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  dateTime: Date;
  ticketPricePaise: number;
  seatsAvailable: number;
}

export type UpdateEventInput = {
  [K in keyof CreateEventInput]?: CreateEventInput[K] | undefined;
};

export async function createEvent(data: CreateEventInput) {
  return prisma.event.create({
    data,
  });
}

export async function getUpcomingEvents() {
  return prisma.event.findMany({
    where: {
      dateTime: {
        gt: new Date(),
      },
    },
    orderBy: {
      dateTime: "asc",
    },
  });
}

export interface SearchEventsInput {
  name?: string | undefined;
  venue?: string | undefined;
  category?: string | undefined;
  startDate?: Date | undefined;
  endDate?: Date | undefined;
  minPricePaise?: number | undefined;
  maxPricePaise?: number | undefined;
}

export async function searchEvents(filters: SearchEventsInput) {
  return prisma.event.findMany({
    where: {
      dateTime: {
        gt: new Date(),
        ...(filters.startDate && { gte: filters.startDate }),
        ...(filters.endDate && { lte: filters.endDate }),
      },

      ...(filters.name && {
        name: {
          contains: filters.name,
        },
      }),

      ...(filters.venue && {
        venue: {
          contains: filters.venue,
        },
      }),

      ...(filters.category && {
        category: {
          contains: filters.category,
        },
      }),

      ...((filters.minPricePaise !== undefined ||
        filters.maxPricePaise !== undefined) && {
        ticketPricePaise: {
          ...(filters.minPricePaise !== undefined && {
            gte: filters.minPricePaise,
          }),
          ...(filters.maxPricePaise !== undefined && {
            lte: filters.maxPricePaise,
          }),
        },
      }),
    },

    orderBy: {
      dateTime: "asc",
    },
  });
}


export async function updateEvent(
  id: number,
  data: UpdateEventInput,
) {
  return prisma.event.update({
    where: { id },
    data: {
      ...(data.eventCode !== undefined && {
        eventCode: data.eventCode,
      }),
      ...(data.name !== undefined && {
        name: data.name,
      }),
      ...(data.venue !== undefined && {
        venue: data.venue,
      }),
      ...(data.category !== undefined && {
        category: data.category,
      }),
      ...(data.dateTime !== undefined && {
        dateTime: data.dateTime,
      }),
      ...(data.ticketPricePaise !== undefined && {
        ticketPricePaise: data.ticketPricePaise,
      }),
      ...(data.seatsAvailable !== undefined && {
        seatsAvailable: data.seatsAvailable,
      }),
    },
  });
}


export async function deleteEvent(id: number) {
  return prisma.event.delete({
    where: { id },
  });
}
export async function addSeats(id: number, additionalSeats: number) {
  const result = await prisma.event.updateMany({
    where: { id },
    data: {
      seatsAvailable: {
        increment: additionalSeats,
      },
    },
  });

  if (result.count === 0) {
    return null;
  }

  return prisma.event.findUnique({
    where: { id },
  });
}