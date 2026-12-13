import express from "express";
import cors from "cors";

import authRoutes from "./routes/auth.routes.js";
import { errorHandler } from "./middleware/error.middleware.js";
import eventRoutes from "./routes/events.routes.js";
import bookingRoutes from "./routes/bookings.routes.js";

const app = express();

app.use(cors());
app.use(express.json());
app.use("/api/bookings", bookingRoutes);

// Health check
app.get("/api/health", (req, res) => {
    res.status(200).json({
        status: "ok",
        message: "Event Ticket Booking API is running"
    });
});

// Authentication routes
app.use("/api/auth", authRoutes);
app.use("/api/events", eventRoutes);

// Central error handler
app.use(errorHandler);

export default app;