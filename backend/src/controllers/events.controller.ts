import type { Request, Response } from "express";
import type { RequestHandler } from "express";
import { z } from "zod";

import {
  createEvent as createEventRecord,
  getUpcomingEvents,
  searchEvents as searchEventRecords,
  updateEvent as updateEventRecord,
  deleteEvent as deleteEventRecord,
} from "../services/events.service.js";

import { addSeats } from "../services/events.service.js";

const createEventSchema = z.object({
  eventCode: z.string().trim().min(1).max(50),
  name: z.string().trim().min(1).max(150),
  venue: z.string().trim().min(1).max(200),
  category: z.string().trim().min(1).max(80),
  dateTime: z.string().datetime().transform((value) => new Date(value)),
  ticketPricePaise: z.number().int().nonnegative(),
  seatsAvailable: z.number().int().positive(),
});

function isDuplicateError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === "P2002"
  );
}

export const createEvent: RequestHandler = async (req, res, next) => {
  const validation = createEventSchema.safeParse(req.body);

  if (!validation.success) {
    res.status(400).json({
      message: "Invalid event details",
      errors: validation.error.flatten(),
    });
    return;
  }

  try {
    const event = await createEventRecord(validation.data);

    res.status(201).json({
      message: "Event created successfully",
      event,
    });
  } catch (error) {
    if (isDuplicateError(error)) {
      res.status(409).json({
        message: "An event with this event code already exists",
      });
      return;
    }

    next(error);
  }
};


export const getEvents: RequestHandler = async (_req, res, next) => {
  try {
    const events = await getUpcomingEvents();

    res.status(200).json({ events });
  } catch (error) {
    next(error);
  }
};


const searchEventsSchema = z
  .object({
    name: z.string().trim().min(1).optional(),
    venue: z.string().trim().min(1).optional(),
    category: z.string().trim().min(1).optional(),

    startDate: z
      .string()
      .datetime()
      .transform((value) => new Date(value))
      .optional(),

    endDate: z
      .string()
      .datetime()
      .transform((value) => new Date(value))
      .optional(),

    minPricePaise: z.coerce.number().int().nonnegative().optional(),
    maxPricePaise: z.coerce.number().int().nonnegative().optional(),
  })
  .refine(
    (filters) =>
      filters.minPricePaise === undefined ||
      filters.maxPricePaise === undefined ||
      filters.minPricePaise <= filters.maxPricePaise,
    {
      message: "Minimum price cannot exceed maximum price",
      path: ["minPricePaise"],
    }
  );

export const searchEvents: RequestHandler = async (req, res, next) => {
  const validation = searchEventsSchema.safeParse(req.query);

  if (!validation.success) {
    res.status(400).json({
      message: "Invalid search filters",
      errors: validation.error.flatten(),
    });
    return;
  }

  try {
    const events = await searchEventRecords(validation.data);

    res.status(200).json({ events });
  } catch (error) {
    next(error);
  }
};


const updateEventSchema = z.object({
  eventCode: z.string().trim().min(1).max(50).optional(),
  name: z.string().trim().min(1).max(150).optional(),
  venue: z.string().trim().min(1).max(200).optional(),
  category: z.string().trim().min(1).max(80).optional(),
  dateTime: z.string().datetime().transform((value) => new Date(value)).optional(),
  ticketPricePaise: z.number().int().nonnegative().optional(),
  seatsAvailable: z.number().int().nonnegative().optional(),
}).refine(
  (data) => Object.keys(data).length > 0,
  { message: "At least one field must be provided" },
);

function getEventId(value: string | string[] | undefined): number | null {
  if (typeof value !== "string") {
    return null;
  }

  const id = Number(value);

  if (!Number.isSafeInteger(id) || id <= 0) {
    return null;
  }

  return id;
}

export const updateEvent: RequestHandler = async (req, res, next) => {
  const id = getEventId(req.params.id ?? "");

  if (id === null) {
    res.status(400).json({ message: "Invalid event ID" });
    return;
  }

  const validation = updateEventSchema.safeParse(req.body);

  if (!validation.success) {
    res.status(400).json({
      message: "Invalid event details",
      errors: validation.error.flatten(),
    });
    return;
  }

  try {
    const event = await updateEventRecord(id, validation.data);

    res.status(200).json({
      message: "Event updated successfully",
      event,
    });
  } catch (error) {
    if (isDuplicateError(error)) {
      res.status(409).json({
        message: "An event with this event code already exists",
      });
      return;
    }

    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "P2025"
    ) {
      res.status(404).json({ message: "Event not found" });
      return;
    }

    next(error);
  }
};

export const deleteEvent: RequestHandler = async (req, res, next) => {
  const id = getEventId(req.params.id ?? "");

  if (id === null) {
    res.status(400).json({ message: "Invalid event ID" });
    return;
  }

  try {
    await deleteEventRecord(id);

    res.status(200).json({
      message: "Event deleted successfully",
    });
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "P2025"
    ) {
      res.status(404).json({ message: "Event not found" });
      return;
    }

    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "P2003"
    ) {
      res.status(409).json({
        message: "Cannot delete an event that has existing bookings",
      });
      return;
    }

    next(error);
  }
};

const addSeatsSchema = z.object({
  additionalSeats: z.number().int().positive(),
});

export async function addSeatsToEvent(req: Request, res: Response) {
  const eventId = getEventId(req.params.id);

  if (eventId === null) {
    return res.status(400).json({
      message: "Invalid event ID",
    });
  }

  const parsed = addSeatsSchema.safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({
      message: "Invalid number of additional seats",
      errors: parsed.error.flatten(),
    });
  }

  try {
    const event = await addSeats(
      eventId,
      parsed.data.additionalSeats
    );

    if (!event) {
      return res.status(404).json({
        message: "Event not found",
      });
    }

    return res.status(200).json({
      message: "Seats added successfully",
      event,
    });
  } catch (error) {
    console.error("Adding seats failed:", error);

    return res.status(500).json({
      message: "Failed to add seats",
    });
  }
}