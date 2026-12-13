import { randomUUID } from "node:crypto";
import { describe, it, expect } from "vitest";
import request from "supertest";
import jwt from "jsonwebtoken";

import app from "../src/app.js";
import { prisma } from "../src/config/prisma.js";

const secret: string = process.env.JWT_SECRET ?? "";

if (!secret) {
  throw new Error("JWT_SECRET is not configured for tests");
}

function generateToken(userId: number) {
  return jwt.sign(
    { userId, role: "USER" },
    secret,
    { expiresIn: "1h" }
  );
}

async function createTestUser() {
  return prisma.user.create({
    data: {
      name: "Test User",
      email: `booking-${randomUUID()}@test.com`,
      passwordHash: "test-password-hash",
    },
  });
}

async function createTestEvent() {
  return prisma.event.create({
    data: {
      eventCode: `EVT-${randomUUID()}`,
      name: "Tech Conference",
      venue: "Bengaluru",
      category: "Technology",
      dateTime: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      ticketPricePaise: 49900,
      seatsAvailable: 100,
    },
  });
}

describe("GET /api/bookings/me", () => {
  it("returns only the authenticated user's bookings", async () => {
    const user1 = await createTestUser();
    const user2 = await createTestUser();

    const event1 = await createTestEvent();
    const event2 = await createTestEvent();

    await prisma.booking.create({
      data: {
        userId: user1.id,
        eventId: event1.id,
        tickets: 2,
        ticketPriceAtBooking: 49900,
        totalPricePaise: 99800,
      },
    });

    await prisma.booking.create({
      data: {
        userId: user2.id,
        eventId: event2.id,
        tickets: 1,
        ticketPriceAtBooking: 49900,
        totalPricePaise: 49900,
      },
    });

    const response = await request(app)
      .get("/api/bookings/me")
      .set("Authorization", `Bearer ${generateToken(user1.id)}`);

    expect(response.status).toBe(200);
    expect(response.body.bookings).toHaveLength(1);
    expect(response.body.bookings[0].userId).toBe(user1.id);
    expect(response.body.bookings[0].eventId).toBe(event1.id);
    expect(response.body.bookings[0].tickets).toBe(2);
    expect(response.body.bookings[0].event.name).toBe("Tech Conference");
  });

  it("rejects unauthenticated requests", async () => {
    const response = await request(app).get("/api/bookings/me");

    expect(response.status).toBe(401);
  });
});