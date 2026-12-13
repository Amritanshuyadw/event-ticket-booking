import { prisma } from "../config/prisma.js";

export async function bookTickets(
  userId: number,
  eventId: number,
  tickets: number
) {
  return prisma.$transaction(async (tx) => {
    // Find the event
    const event = await tx.event.findUnique({
      where: { id: eventId },
    });

    if (!event) {
      return { status: "NOT_FOUND" as const };
    }

    // Prevent booking past events
    const now = new Date();

    if (event.dateTime <= now) {
      return { status: "EVENT_STARTED" as const };
    }

    // Atomically reserve seats only if enough are available
    const seatUpdate = await tx.event.updateMany({
      where: {
        id: eventId,
        dateTime: { gt: now },
        seatsAvailable: { gte: tickets },
      },
      data: {
        seatsAvailable: { decrement: tickets },
      },
    });

    if (seatUpdate.count === 0) {
      const currentEvent = await tx.event.findUnique({
        where: { id: eventId },
      });

      if (!currentEvent) {
        return { status: "NOT_FOUND" as const };
      }

      if (currentEvent.dateTime <= now) {
        return { status: "EVENT_STARTED" as const };
      }

      return { status: "INSUFFICIENT_SEATS" as const };
    }

    // Calculate the price using the event's current ticket price
    const totalPricePaise = event.ticketPricePaise * tickets;

    // Create the booking
    const booking = await tx.booking.create({
      data: {
        userId,
        eventId,
        tickets,
        ticketPriceAtBooking: event.ticketPricePaise,
        totalPricePaise,
        status: "CONFIRMED",
      },
    });

    return {
      status: "BOOKED" as const,
      booking,
    };
  });
}

export async function getBookingsForUser(userId: number) {
  return prisma.booking.findMany({
    where: {
      userId,
    },
    include: {
      event: true,
    },
    orderBy: {
      bookedAt: "desc",
    },
  });
}

export async function cancelBooking(bookingId: number, userId: number) {
  return prisma.$transaction(async (tx) => {
    const booking = await tx.booking.findUnique({
      where: { id: bookingId },
      include: { event: true },
    });

    if (!booking) {
      return { status: "NOT_FOUND" as const };
    }

    if (booking.userId !== userId) {
      return { status: "FORBIDDEN" as const };
    }

    if (booking.status === "CANCELLED") {
      return { status: "ALREADY_CANCELLED" as const };
    }

    if (booking.event.dateTime <= new Date()) {
      return { status: "EVENT_STARTED" as const };
    }

    // Update only a confirmed booking.
    // This prevents restoring seats twice if cancellation is repeated.
    const updateResult = await tx.booking.updateMany({
      where: {
        id: bookingId,
        userId,
        status: "CONFIRMED",
      },
      data: {
        status: "CANCELLED",
      },
    });

    if (updateResult.count === 0) {
      return { status: "ALREADY_CANCELLED" as const };
    }

    // Restore the tickets to the event.
    await tx.event.update({
      where: { id: booking.eventId },
      data: {
        seatsAvailable: {
          increment: booking.tickets,
        },
      },
    });

    const updatedBooking = await tx.booking.findUnique({
      where: { id: bookingId },
      include: { event: true },
    });

    return {
      status: "CANCELLED" as const,
      booking: updatedBooking,
    };
  });
}
