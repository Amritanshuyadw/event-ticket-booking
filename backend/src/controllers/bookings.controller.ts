import type { Request, Response } from "express";
import { z } from "zod";

import {
  bookTickets,
  getBookingsForUser,
  cancelBooking,
} from "../services/bookings.service.js";

const bookingSchema = z.object({
  tickets: z.number().int().min(1),
});

function parseEventId(value: string | string[] | undefined): number | null {
  if (typeof value !== "string") {
    return null;
  }

  const id = Number(value);

  if (!Number.isSafeInteger(id) || id <= 0) {
    return null;
  }

  return id;
}

export async function bookEvent(req: Request, res: Response) {
  const eventId = parseEventId(req.params.id);

  if (eventId === null) {
    return res.status(400).json({
      message: "Invalid event ID",
    });
  }

  const parsed = bookingSchema.safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({
      message: "Invalid booking details",
      errors: parsed.error.flatten(),
    });
  }

  const user = req.user;

  if (!user) {
    return res.status(401).json({
      message: "Authentication required",
    });
  }

  try {
    const result = await bookTickets(
      user.userId,
      eventId,
      parsed.data.tickets
    );

    if (result.status === "NOT_FOUND") {
      return res.status(404).json({
        message: "Event not found",
      });
    }

    if (result.status === "EVENT_STARTED") {
      return res.status(409).json({
        message: "Cannot book tickets for an event that has already started",
      });
    }

    if (result.status === "INSUFFICIENT_SEATS") {
      return res.status(409).json({
        message: "Not enough seats available",
      });
    }

    return res.status(201).json({
      message: "Booking confirmed successfully",
      booking: result.booking,
    });
  } catch (error) {
    console.error("Booking creation failed:", error);

    return res.status(500).json({
      message: "Failed to create booking",
    });
  }
}

export async function getMyBookings(req: Request, res: Response) {
  const user = req.user;

  if (!user) {
    return res.status(401).json({
      message: "Authentication required",
    });
  }

  try {
    const bookings = await getBookingsForUser(user.userId);

    return res.status(200).json({
      bookings,
    });
  } catch (error) {
    console.error("Fetching bookings failed:", error);

    return res.status(500).json({
      message: "Failed to fetch bookings",
    });
  }
}


export async function cancelMyBooking(req: Request, res: Response) {
  const user = req.user;

  if (!user) {
    return res.status(401).json({
      message: "Authentication required",
    });
  }

  const bookingId = Number(req.params.id);

  if (!Number.isSafeInteger(bookingId) || bookingId <= 0) {
    return res.status(400).json({
      message: "Invalid booking ID",
    });
  }

  try {
    const result = await cancelBooking(bookingId, user.userId);

    switch (result.status) {
      case "NOT_FOUND":
        return res.status(404).json({
          message: "Booking not found",
        });

      case "FORBIDDEN":
        return res.status(403).json({
          message: "You cannot cancel another user's booking",
        });

      case "ALREADY_CANCELLED":
        return res.status(409).json({
          message: "Booking is already cancelled",
        });

      case "EVENT_STARTED":
        return res.status(409).json({
          message: "Cannot cancel booking after the event has started",
        });

      case "CANCELLED":
        return res.status(200).json({
          message: "Booking cancelled successfully",
          booking: result.booking,
        });
    }
  } catch (error) {
    console.error("Booking cancellation failed:", error);

    return res.status(500).json({
      message: "Failed to cancel booking",
    });
  }
}
