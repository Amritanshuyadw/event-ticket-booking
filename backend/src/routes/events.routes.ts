
import { Router } from "express";

import {
  authenticate,
  authorize,
} from "../middleware/auth.middleware.js";

import { bookEvent } from "../controllers/bookings.controller.js";
import { addSeatsToEvent } from "../controllers/events.controller.js";

import {
  createEvent,
  getEvents,
  searchEvents,
  updateEvent,
  deleteEvent,
} from "../controllers/events.controller.js";

const router = Router();

// Public routes
router.get("/search", searchEvents);
router.get("/", getEvents);
router.put("/:id", authenticate, authorize("ADMIN"), updateEvent);
router.delete("/:id", authenticate, authorize("ADMIN"), deleteEvent);

router.post("/:id/book", authenticate, bookEvent);

// Admin-only routes
router.post("/", authenticate, authorize("ADMIN"), createEvent);
router.post(
  "/:id/add-seats",
  authenticate,
  authorize("ADMIN"),
  addSeatsToEvent
);

export default router;
