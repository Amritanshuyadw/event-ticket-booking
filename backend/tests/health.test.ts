import { describe, it, expect } from "vitest";
import request from "supertest";

import app from "../src/app.js";

describe("GET /api/health", () => {

    it("should return successful health check response", async () => {

        const response = await request(app)
            .get("/api/health");

        expect(response.status).toBe(200);

        expect(response.body).toEqual({
            status: "ok",
            message: "Event Ticket Booking API is running"
        });

    });

});