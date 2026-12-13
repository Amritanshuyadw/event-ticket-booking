
import { Router } from "express";

import {
  authenticate,
  authorize,
} from "../middleware/auth.middleware.js";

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

// Admin-only routes
router.post("/", authenticate, authorize("ADMIN"), createEvent);

export default router;
