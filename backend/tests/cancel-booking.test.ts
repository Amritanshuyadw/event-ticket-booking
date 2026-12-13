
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
  return jwt.sign({ userId, role: "USER" }, secret, {
    expiresIn: "1h",
  });
}

async function createTestUser() {
  return prisma.user.create({
    data: {
      name: "Test User",
      email: `cancel-${randomUUID()}@test.com`,
      passwordHash: "test-password-hash",
    },
  });
}

async function createTestEvent(
  dateTime = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
) {
  return prisma.event.create({
    data: {
      eventCode: `EVT-${randomUUID()}`,
      name: "Tech Conference",
      venue: "Bengaluru",
      category: "Technology",
      dateTime,
      ticketPricePaise: 49900,
      seatsAvailable: 10,
    },
  });
}

describe("POST /api/bookings/:id/cancel", () => {
  it("cancels a booking and restores the event seats", async () => {
    const user = await createTestUser();
    const event = await createTestEvent();

    const booking = await prisma.booking.create({
      data: {
        userId: user.id,
        eventId: event.id,
        tickets: 2,
        ticketPriceAtBooking: 49900,
        totalPricePaise: 99800,
      },
    });

    // Simulate seats already deducted during booking.
    await prisma.event.update({
      where: { id: event.id },
      data: { seatsAvailable: 8 },
    });

    const response = await request(app)
      .post(`/api/bookings/${booking.id}/cancel`)
      .set("Authorization", `Bearer ${generateToken(user.id)}`);

    expect(response.status).toBe(200);
    expect(response.body.booking.status).toBe("CANCELLED");

    const updatedEvent = await prisma.event.findUnique({
      where: { id: event.id },
    });

    expect(updatedEvent?.seatsAvailable).toBe(10);
  });

  it("does not allow a user to cancel someone else's booking", async () => {
    const owner = await createTestUser();
    const otherUser = await createTestUser();
    const event = await createTestEvent();

    const booking = await prisma.booking.create({
      data: {
        userId: owner.id,
        eventId: event.id,
        tickets: 2,
        ticketPriceAtBooking: 49900,
        totalPricePaise: 99800,
      },
    });

    const response = await request(app)
      .post(`/api/bookings/${booking.id}/cancel`)
      .set("Authorization", `Bearer ${generateToken(otherUser.id)}`);

    expect(response.status).toBe(403);

    const unchangedBooking = await prisma.booking.findUnique({
      where: { id: booking.id },
    });

    expect(unchangedBooking?.status).toBe("CONFIRMED");
  });

  it("does not allow cancelling an already cancelled booking", async () => {
    const user = await createTestUser();
    const event = await createTestEvent();

    const booking = await prisma.booking.create({
      data: {
        userId: user.id,
        eventId: event.id,
        tickets: 2,
        ticketPriceAtBooking: 49900,
        totalPricePaise: 99800,
        status: "CANCELLED",
      },
    });

    const response = await request(app)
      .post(`/api/bookings/${booking.id}/cancel`)
      .set("Authorization", `Bearer ${generateToken(user.id)}`);

    expect(response.status).toBe(409);
  });

  it("does not allow cancelling a booking after the event has started", async () => {
    const user = await createTestUser();
    const event = await createTestEvent(
      new Date(Date.now() - 60 * 1000)
    );

    const booking = await prisma.booking.create({
      data: {
        userId: user.id,
        eventId: event.id,
        tickets: 2,
        ticketPriceAtBooking: 49900,
        totalPricePaise: 99800,
      },
    });

    const response = await request(app)
      .post(`/api/bookings/${booking.id}/cancel`)
      .set("Authorization", `Bearer ${generateToken(user.id)}`);

    expect(response.status).toBe(409);
  });
});
