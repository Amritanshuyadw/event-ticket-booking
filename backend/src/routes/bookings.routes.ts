import { Router } from "express";
import { authenticate } from "../middleware/auth.middleware.js";
import { getMyBookings } from "../controllers/bookings.controller.js";
import { cancelMyBooking } from "../controllers/bookings.controller.js";

const router = Router();

router.get("/me", authenticate, getMyBookings);
router.post("/:id/cancel", authenticate, cancelMyBooking);

export default router;